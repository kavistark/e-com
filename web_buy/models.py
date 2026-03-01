from django.conf import settings
from django.db import models
from django.utils.text import slugify
import uuid


class Product(models.Model):
    name = models.CharField(max_length=160)
    slug = models.SlugField(max_length=180, unique=True, blank=True)

    category = models.CharField(max_length=80, blank=True)
    tag = models.CharField(max_length=60, blank=True)
    description = models.TextField(blank=True)

    price = models.PositiveIntegerField()  # INR
    rating = models.DecimalField(max_digits=3, decimal_places=1, default=4.5)

    image_url = models.URLField(blank=True)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)[:160] or "product"
            slug = base
            count = 1
            while Product.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                count += 1
                slug = f"{base}-{count}"
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Profile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    phone = models.CharField(max_length=20, blank=True)

    def __str__(self):
        return self.user.username


class Order(models.Model):
    STATUS_CHOICES = [
        ("PLACED", "Placed"),
        ("PACKED", "Packed"),
        ("SHIPPED", "Shipped"),
        ("DELIVERED", "Delivered"),
        ("CANCELLED", "Cancelled"),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    order_id = models.CharField(max_length=16, unique=True, editable=False)

    placed_at = models.DateTimeField(auto_now_add=True)

    pay_method = models.CharField(max_length=20, default="COD")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="PLACED")

    ship_name = models.CharField(max_length=140)
    ship_phone = models.CharField(max_length=20)
    ship_address = models.TextField()
    ship_city = models.CharField(max_length=80)

    subtotal = models.PositiveIntegerField(default=0)
    shipping = models.PositiveIntegerField(default=0)
    gst = models.PositiveIntegerField(default=0)
    total = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-placed_at"]

    def save(self, *args, **kwargs):
        if not self.order_id:
            self.order_id = ("ORD" + uuid.uuid4().hex[:9]).upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.order_id


class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name="items", on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    price = models.PositiveIntegerField()
    qty = models.PositiveIntegerField(default=1)

    def line_total(self):
        return self.price * self.qty

    def __str__(self):
        return f"{self.order.order_id} - {self.product.name}"