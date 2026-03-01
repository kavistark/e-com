from django.contrib import admin
from .models import Product, Profile, Order, OrderItem


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "price", "category", "is_active", "created_at")
    list_filter = ("category", "is_active")
    search_fields = ("name", "category", "tag")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "phone")


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("price",)


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_id", "user", "status", "total", "placed_at")
    list_filter = ("status", "placed_at")
    search_fields = ("order_id", "user__username")
    inlines = [OrderItemInline]