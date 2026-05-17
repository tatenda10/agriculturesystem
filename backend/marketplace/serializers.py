from decimal import Decimal
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Produce, Order, Message, Payment, Delivery, PriceInsight

User = get_user_model()


class ProduceSerializer(serializers.ModelSerializer):
    farmer_name = serializers.CharField(source='farmer.get_full_name', read_only=True)
    farmer_email = serializers.CharField(source='farmer.email', read_only=True)
    farmer_phone = serializers.CharField(source='farmer.phone', read_only=True)
    
    class Meta:
        model = Produce
        fields = ['id', 'name', 'description', 'category', 'quantity', 'unit', 
                  'price_per_unit', 'location', 'province', 'district', 
                  'farmer', 'farmer_name', 'farmer_email', 'farmer_phone',
                  'is_available', 'created_at', 'updated_at']
        read_only_fields = ['farmer']


class OrderSerializer(serializers.ModelSerializer):
    buyer = serializers.PrimaryKeyRelatedField(read_only=True)
    seller = serializers.PrimaryKeyRelatedField(read_only=True)
    produce = serializers.PrimaryKeyRelatedField(queryset=Produce.objects.filter(is_available=True))
    quantity = serializers.DecimalField(max_digits=10, decimal_places=2)
    unit_price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    total_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    order_number = serializers.CharField(read_only=True)
    delivery_date = serializers.DateField(input_formats=['%Y-%m-%d'])
    buyer_name = serializers.CharField(source='buyer.get_full_name', read_only=True)
    buyer_email = serializers.CharField(source='buyer.email', read_only=True)
    buyer_phone = serializers.CharField(source='buyer.phone', read_only=True)
    seller_name = serializers.CharField(source='seller.get_full_name', read_only=True)
    seller_email = serializers.CharField(source='seller.email', read_only=True)
    seller_phone = serializers.CharField(source='seller.phone', read_only=True)
    produce_name = serializers.CharField(source='produce.name', read_only=True)
    produce_unit = serializers.CharField(source='produce.unit', read_only=True)
    
    class Meta:
        model = Order
        fields = ['id', 'order_number', 'buyer', 'seller', 'produce', 'quantity', 
                  'unit_price', 'total_amount', 'status', 'payment_status',
                  'delivery_address', 'delivery_date', 'notes', 'created_at', 'updated_at',
                  'buyer_name', 'buyer_email', 'buyer_phone', 'seller_name', 
                  'seller_email', 'seller_phone', 'produce_name', 'produce_unit']
        read_only_fields = ['buyer', 'seller', 'unit_price', 'total_amount', 'order_number', 'status', 'payment_status']

    def validate(self, attrs):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        produce = attrs.get('produce') or getattr(self.instance, 'produce', None)
        quantity = attrs.get('quantity') if 'quantity' in attrs else getattr(self.instance, 'quantity', None)

        if request and request.method == 'POST':
            if not user or user.role != 'buyer':
                raise serializers.ValidationError('Only buyers can place orders.')

            if not produce:
                raise serializers.ValidationError({'produce': 'Produce is required.'})

            if produce.farmer_id == user.id:
                raise serializers.ValidationError({'produce': 'You cannot order your own produce.'})

            if not produce.is_available:
                raise serializers.ValidationError({'produce': 'This produce is no longer available.'})

        if produce and quantity is not None:
            quantity_decimal = Decimal(str(quantity))
            if quantity_decimal <= 0:
                raise serializers.ValidationError({'quantity': 'Quantity must be greater than zero.'})

            if request and request.method == 'POST' and quantity_decimal > produce.quantity:
                raise serializers.ValidationError({
                    'quantity': f'Only {produce.quantity} {produce.unit} currently available.'
                })

        return attrs

    def create(self, validated_data):
        request = self.context['request']
        produce = validated_data.pop('produce')
        quantity = Decimal(str(validated_data.pop('quantity')))
        unit_price = produce.price_per_unit
        total_amount = quantity * unit_price

        order = Order.objects.create(
            buyer=request.user,
            seller=produce.farmer,
            produce=produce,
            quantity=quantity,
            unit_price=unit_price,
            total_amount=total_amount,
            **validated_data,
        )

        remaining_quantity = produce.quantity - quantity
        produce.quantity = remaining_quantity
        if remaining_quantity <= 0:
            produce.quantity = Decimal('0')
            produce.is_available = False
        produce.save(update_fields=['quantity', 'is_available', 'updated_at'])

        return order


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.get_full_name', read_only=True)
    sender_email = serializers.CharField(source='sender.email', read_only=True)
    recipient_name = serializers.CharField(source='recipient.get_full_name', read_only=True)
    recipient_email = serializers.CharField(source='recipient.email', read_only=True)
    order_number = serializers.CharField(source='order_related.order_number', read_only=True, allow_null=True)
    
    class Meta:
        model = Message
        fields = ['id', 'sender', 'recipient', 'content', 'is_read', 'order_related',
                  'created_at', 'sender_name', 'sender_email', 'recipient_name', 
                  'recipient_email', 'order_number']
        read_only_fields = ['sender', 'recipient', 'order_related']


class PaymentSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    user_email = serializers.CharField(source='user.email', read_only=True)
    order_number = serializers.CharField(source='order.order_number', read_only=True, allow_null=True)
    
    class Meta:
        model = Payment
        fields = ['id', 'user', 'order', 'type', 'amount', 'status', 
                  'payment_method', 'transaction_id', 'description', 'created_at', 
                  'processed_at', 'user_name', 'user_email', 'order_number']
        read_only_fields = ['user', 'order']


class DeliverySerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    buyer_name = serializers.CharField(source='order.buyer.get_full_name', read_only=True)
    seller_name = serializers.CharField(source='order.seller.get_full_name', read_only=True)
    produce_name = serializers.CharField(source='order.produce.name', read_only=True)
    quantity = serializers.DecimalField(source='order.quantity', max_digits=10, decimal_places=2, read_only=True)
    unit = serializers.CharField(source='order.produce.unit', read_only=True)
    
    class Meta:
        model = Delivery
        fields = ['id', 'order', 'pickup_location', 'dropoff_location', 'driver_name',
                  'driver_phone', 'status', 'scheduled_date', 'delivered_date', 
                  'notes', 'created_at', 'updated_at', 'order_number', 'buyer_name',
                  'seller_name', 'produce_name', 'quantity', 'unit']

    def validate_order(self, order):
        request = self.context.get('request')
        user = getattr(request, 'user', None)

        if user and user.role == 'farmer' and order.seller_id != user.id:
            raise serializers.ValidationError('You can only create deliveries for your own orders.')

        if order.status != Order.Status.CONFIRMED:
            raise serializers.ValidationError('Only confirmed orders can be scheduled for delivery.')

        if not self.instance and Delivery.objects.filter(order=order).exists():
            raise serializers.ValidationError('A delivery already exists for this order.')

        return order

    def validate_driver_phone(self, value):
        phone = ''.join(character for character in str(value or '') if character.isdigit())
        if value and not phone:
            raise serializers.ValidationError('Driver phone must contain numerals only.')
        return phone


class PriceInsightSerializer(serializers.ModelSerializer):
    class Meta:
        model = PriceInsight
        fields = ['id', 'produce_name', 'current_price', 'suggested_price', 
                  'price_change_percentage', 'trend', 'confidence_score', 
                  'market_demand', 'supply_level', 'factors', 'price_range_min',
                  'price_range_max', 'price_range_avg', 'last_updated']
