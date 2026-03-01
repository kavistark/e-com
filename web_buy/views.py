from django.contrib import messages
from django.contrib.auth import authenticate, login
from django.contrib.auth.decorators import login_required
from django.contrib.auth.views import LoginView, LogoutView
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404, redirect, render

from .forms import RegisterForm, ProfileForm
from .models import Product, Profile, Order, OrderItem


# ---------------------------
# Session Cart Helpers
# cart stored as: session["cart"] = {"1": 2, "5": 1}
# ---------------------------
CART_KEY = "cart"


def _get_cart(session):
    return session.get(CART_KEY, {})


def _save_cart(session, cart: dict):
    session[CART_KEY] = cart
    session.modified = True


def cart_add(session, product_id: int, qty: int = 1):
    cart = _get_cart(session)
    pid = str(product_id)
    qty = max(1, int(qty or 1))
    cart[pid] = cart.get(pid, 0) + qty
    _save_cart(session, cart)


def cart_set_qty(session, product_id: int, qty: int):
    cart = _get_cart(session)
    pid = str(product_id)
    cart[pid] = max(1, int(qty or 1))
    _save_cart(session, cart)


def cart_remove(session, product_id: int):
    cart = _get_cart(session)
    pid = str(product_id)
    if pid in cart:
        del cart[pid]
    _save_cart(session, cart)


def cart_clear(session):
    _save_cart(session, {})


def cart_items_and_totals(session):
    cart = _get_cart(session)
    if not cart:
        return [], {"subtotal": 0, "shipping": 0, "gst": 0, "total": 0}

    ids = [int(x) for x in cart.keys()]
    products = Product.objects.filter(id__in=ids, is_active=True)
    pmap = {p.id: p for p in products}

    items = []
    subtotal = 0

    for pid_str, qty in cart.items():
        pid = int(pid_str)
        p = pmap.get(pid)
        if not p:
            continue
        qty = max(1, int(qty))
        line_total = p.price * qty
        subtotal += line_total
        items.append({"product": p, "qty": qty, "line_total": line_total})

    shipping = 0 if subtotal >= 2999 or subtotal == 0 else 99
    gst = round(subtotal * 0.05)
    total = subtotal + shipping + gst

    return items, {"subtotal": subtotal, "shipping": shipping, "gst": gst, "total": total}


# ---------------------------
# Pages
# ---------------------------
def home(request):
    featured = Product.objects.filter(is_active=True).order_by("-created_at")[:4]
    return render(request, "web_buy/index.html", {"featured": featured})


def products(request):
    q = (request.GET.get("q") or "").strip()
    cat = request.GET.get("category", "All")
    sort = request.GET.get("sort", "")

    qs = Product.objects.filter(is_active=True)

    if q:
        qs = qs.filter(
            Q(name__icontains=q) |
            Q(category__icontains=q) |
            Q(tag__icontains=q)
        )

    categories = ["All"] + sorted(
        Product.objects.filter(is_active=True)
        .exclude(category="")
        .values_list("category", flat=True)
        .distinct()
    )

    if cat and cat != "All":
        qs = qs.filter(category=cat)

    if sort == "price_low":
        qs = qs.order_by("price")
    elif sort == "price_high":
        qs = qs.order_by("-price")
    elif sort == "rating":
        qs = qs.order_by("-rating")
    else:
        qs = qs.order_by("-created_at")

    return render(request, "web_buy/products.html", {
        "products": qs,
        "categories": categories,
        "q": q,
        "cat": cat,
        "sort": sort,
    })


def product_detail(request, slug):
    product = get_object_or_404(Product, slug=slug, is_active=True)

    if request.method == "POST":
        qty = int(request.POST.get("qty", 1) or 1)
        cart_add(request.session, product.id, qty)
        messages.success(request, f"Added to cart: {product.name}")
        return redirect("cart")

    return render(request, "web_buy/product_detail.html", {"product": product})


def cart(request):
    items, totals = cart_items_and_totals(request.session)
    return render(request, "web_buy/cart.html", {"items": items, "totals": totals})


def cart_add_view(request, product_id):
    if request.method == "POST":
        qty = int(request.POST.get("qty", 1) or 1)
        cart_add(request.session, product_id, qty)
        messages.success(request, "Added to cart.")
    return redirect(request.POST.get("next") or "cart")


def cart_update_view(request, product_id):
    if request.method == "POST":
        qty = int(request.POST.get("qty", 1) or 1)
        cart_set_qty(request.session, product_id, qty)
    return redirect("cart")


def cart_remove_view(request, product_id):
    if request.method == "POST":
        cart_remove(request.session, product_id)
        messages.info(request, "Removed from cart.")
    return redirect("cart")


@login_required
def checkout(request):
    items, totals = cart_items_and_totals(request.session)
    if not items:
        messages.warning(request, "Your cart is empty.")
        return redirect("products")

    profile, _ = Profile.objects.get_or_create(user=request.user)

    if request.method == "POST":
        ship_name = (request.POST.get("ship_name") or "").strip()
        ship_phone = (request.POST.get("ship_phone") or "").strip()
        ship_address = (request.POST.get("ship_address") or "").strip()
        ship_city = (request.POST.get("ship_city") or "").strip()
        pay_method = request.POST.get("pay_method") or "COD"

        if not (ship_name and ship_phone and ship_address and ship_city):
            messages.error(request, "Please fill all shipping details.")
            return redirect("checkout")

        with transaction.atomic():
            order = Order.objects.create(
                user=request.user,
                pay_method=pay_method,
                ship_name=ship_name,
                ship_phone=ship_phone,
                ship_address=ship_address,
                ship_city=ship_city,
                subtotal=totals["subtotal"],
                shipping=totals["shipping"],
                gst=totals["gst"],
                total=totals["total"],
            )

            for it in items:
                p = it["product"]
                OrderItem.objects.create(
                    order=order,
                    product=p,
                    price=p.price,
                    qty=it["qty"],
                )

        cart_clear(request.session)
        messages.success(request, f"Order placed successfully: {order.order_id}")
        return redirect("account")

    prefill = {
        "ship_name": request.user.get_full_name() or request.user.username,
        "ship_phone": profile.phone,
    }

    return render(request, "web_buy/checkout.html", {
        "items": items,
        "totals": totals,
        "prefill": prefill,
    })


@login_required
def account(request):
    profile, _ = Profile.objects.get_or_create(user=request.user)
    orders = Order.objects.filter(user=request.user).order_by("-placed_at")

    if request.method == "POST":
        form = ProfileForm(request.POST, instance=profile)
        if form.is_valid():
            form.save()
            messages.success(request, "Profile updated.")
            return redirect("account")
    else:
        form = ProfileForm(instance=profile)

    return render(request, "web_buy/account.html", {
        "profile": profile,
        "form": form,
        "orders": orders,
    })


def register(request):
    if request.user.is_authenticated:
        return redirect("account")

    if request.method == "POST":
        form = RegisterForm(request.POST)
        if form.is_valid():
            user = form.save(commit=False)
            user.email = form.cleaned_data["email"]

            full_name = form.cleaned_data.get("full_name", "").strip()
            parts = full_name.split()
            user.first_name = parts[0] if parts else ""
            user.last_name = " ".join(parts[1:]) if len(parts) > 1 else ""

            user.save()

            Profile.objects.create(
                user=user,
                phone=form.cleaned_data.get("phone", "")
            )

            # auto login
            username = form.cleaned_data["username"]
            password = form.cleaned_data["password1"]
            u = authenticate(request, username=username, password=password)
            if u:
                login(request, u)

            messages.success(request, "Account created successfully.")
            return redirect("account")
    else:
        form = RegisterForm()

    return render(request, "web_buy/register.html", {"form": form})


def UserLoginView(request):
    if request.user.is_authenticated:
        return redirect("account")

    if request.method == "POST":
        username = request.POST.get("username")
        password = request.POST.get("password")

        user = authenticate(request, username=username, password=password)

        if user:
            login(request, user)
            messages.success(request, "Login successful.")
            return redirect("home")
        else:
            messages.error(request, "Invalid username or password.")

    return render(request, "web_buy/login.html")

class UserLogoutView(LogoutView):
    pass