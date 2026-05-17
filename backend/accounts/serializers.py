"""
Serializers for registration, login, and profile.
API-ready for future USSD/SMS (compact payloads).
"""
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Profile

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Minimal user representation (safe for responses). Hides placeholder emails."""
    profile = serializers.SerializerMethodField()
    email = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'email', 'phone', 'first_name', 'last_name', 'role',
            'date_joined', 'profile'
        )
        read_only_fields = fields

    def get_email(self, obj):
        # Hide internal placeholder (phone-only users)
        if obj.email and (obj.email.endswith('@agri.local') or obj.email.startswith('phone_') or obj.email.startswith('admin_')):
            return None
        return obj.email

    def get_profile(self, obj):
        try:
            return ProfileSerializer(obj.profile).data
        except Profile.DoesNotExist:
            return None


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = ('display_name', 'location', 'province', 'district', 'avatar', 'updated_at')
        read_only_fields = ('updated_at',)


class RegisterSerializer(serializers.ModelSerializer):
    """Register as Farmer or Buyer. Email or phone required."""
    password = serializers.CharField(write_only=True, min_length=8, style={'input_type': 'password'})
    password_confirm = serializers.CharField(write_only=True, style={'input_type': 'password'})
    display_name = serializers.CharField(required=False, allow_blank=True)
    location = serializers.CharField(required=False, allow_blank=True)
    province = serializers.CharField(required=False, allow_blank=True)
    district = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = (
            'email', 'phone', 'password', 'password_confirm',
            'first_name', 'last_name', 'role',
            'display_name', 'location', 'province', 'district',
        )

    def validate(self, data):
        if not data.get('email') and not data.get('phone'):
            raise serializers.ValidationError('Provide either email or phone number.')
        if data.get('password') != data.get('password_confirm'):
            raise serializers.ValidationError({'password_confirm': 'Passwords do not match.'})
        if data.get('role') not in ('farmer', 'buyer'):
            raise serializers.ValidationError({'role': 'Role must be farmer or buyer.'})
        return data

    def create(self, validated_data):
        password = validated_data.pop('password')
        validated_data.pop('password_confirm')
        profile_data = {
            k: validated_data.pop(k, '')
            for k in ('display_name', 'location', 'province', 'district')
            if k in validated_data
        }
        user = User.objects.create_user(
            email=validated_data.get('email') or None,
            phone=validated_data.get('phone') or None,
            password=password,
            role=validated_data.get('role', 'farmer'),
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
        )
        Profile.objects.create(user=user, **profile_data)
        return user


class LoginSerializer(serializers.Serializer):
    """Login with email or phone + password. Returns JWT."""
    email = serializers.EmailField(required=False, allow_blank=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, style={'input_type': 'password'})

    def validate(self, data):
        email = data.get('email') or None
        phone = data.get('phone') or None
        if not email and not phone:
            raise serializers.ValidationError('Provide email or phone.')
        user = None
        if email:
            user = User.objects.filter(email=email).first()
        elif phone:
            user = User.objects.filter(phone=phone).first()
        if not user or not user.check_password(data['password']):
            raise serializers.ValidationError('Invalid credentials.')
        if not user.is_active:
            raise serializers.ValidationError('Account is disabled.')
        data['user'] = user
        return data
