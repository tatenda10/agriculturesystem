"""
User and profile models for Farmer, Buyer, Admin.
Designed for low-connectivity: phone/email as identifiers.
"""
from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager


class UserManager(BaseUserManager):
    """Custom manager for User with email/phone and role."""

    def create_user(self, email=None, phone=None, password=None, role='farmer', **extra_fields):
        if not email and not phone:
            raise ValueError('User must have an email or phone number.')
        # Django USERNAME_FIELD must be unique; use placeholder for phone-only users
        if not email and phone:
            email = self.normalize_email(f"phone_{phone}@agri.local")
        else:
            email = self.normalize_email(email) if email else None
        user = self.model(email=email, phone=phone or None, role=role, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email=None, phone=None, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', 'admin')
        if extra_fields.get('role') != 'admin':
            raise ValueError('Superuser must have role=admin.')
        if not email and not phone:
            raise ValueError('Superuser must have email or phone.')
        if not email and phone:
            email = self.normalize_email(f"admin_{phone}@agri.local")
        return self.create_user(email=email, phone=phone, password=password, **extra_fields)


class User(AbstractUser):
    """Custom user: Farmer, Buyer, or Admin. Identified by email and/or phone."""

    class Role(models.TextChoices):
        FARMER = 'farmer', 'Farmer'
        BUYER = 'buyer', 'Buyer'
        ADMIN = 'admin', 'Admin'

    username = None  # use email/phone instead
    email = models.EmailField(unique=True)  # set directly or placeholder for phone-only users
    phone = models.CharField(max_length=20, blank=True, null=True, unique=True)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.FARMER)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []  # email/phone set in create_superuser

    objects = UserManager()

    def __str__(self):
        return self.email or self.phone or str(self.pk)

    def get_identifier(self):
        """For USSD/SMS: primary contact identifier."""
        return self.email or self.phone


class Profile(models.Model):
    """Extended profile for Farmer/Buyer: location, display name, etc."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    display_name = models.CharField(max_length=120, blank=True)
    # Location for market linkage (e.g. district, province)
    location = models.CharField(max_length=255, blank=True)
    province = models.CharField(max_length=100, blank=True)
    district = models.CharField(max_length=100, blank=True)
    # Optional for low bandwidth
    avatar = models.ImageField(upload_to='profiles/', blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_profile'

    def __str__(self):
        return f"Profile of {self.user}"
