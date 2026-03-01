from django.urls import path
from . import views

urlpatterns = [
    # Home & products
    path("home/", views.home, name="home"),
    path("products/", views.products, name="products"),
    path("product/<slug:slug>/", views.product_detail, name="product_detail"),

    # Cart
    path("cart/", views.cart, name="cart"),
    path("cart/add/<int:product_id>/", views.cart_add_view, name="cart_add"),
    path("cart/update/<int:product_id>/", views.cart_update_view, name="cart_update"),
    path("cart/remove/<int:product_id>/", views.cart_remove_view, name="cart_remove"),

    # Checkout & account
    path("checkout/", views.checkout, name="checkout"),
    path("account/", views.account, name="account"),

    # Authentication
    path("register/", views.register, name="register"),
    path("", views.UserLoginView, name="login"),
    path("logout/", views.UserLogoutView.as_view(), name="logout"),
]