from django import forms
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User

from .models import Profile


class RegisterForm(UserCreationForm):
    full_name = forms.CharField(
        max_length=150,
        required=True,
        widget=forms.TextInput(attrs={
            "class": "input",
            "placeholder": "Full Name"
        })
    )

    email = forms.EmailField(
        required=True,
        widget=forms.EmailInput(attrs={
            "class": "input",
            "placeholder": "Email Address"
        })
    )

    phone = forms.CharField(
        max_length=20,
        required=False,
        widget=forms.TextInput(attrs={
            "class": "input",
            "placeholder": "Phone (optional)"
        })
    )

    class Meta:
        model = User
        fields = (
            "username",
            "full_name",
            "email",
            "phone",
            "password1",
            "password2",
        )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        # Add UI classes & placeholders to default Django fields
        self.fields["username"].widget.attrs.update({
            "class": "input",
            "placeholder": "Username"
        })
        self.fields["password1"].widget.attrs.update({
            "class": "input",
            "placeholder": "Password"
        })
        self.fields["password2"].widget.attrs.update({
            "class": "input",
            "placeholder": "Confirm Password"
        })

    def clean_email(self):
        email = self.cleaned_data.get("email")
        if User.objects.filter(email=email).exists():
            raise forms.ValidationError("Email already registered.")
        return email


class ProfileForm(forms.ModelForm):
    phone = forms.CharField(
        max_length=20,
        required=False,
        widget=forms.TextInput(attrs={
            "class": "input",
            "placeholder": "Phone Number"
        })
    )

    class Meta:
        model = Profile
        fields = ("phone",)