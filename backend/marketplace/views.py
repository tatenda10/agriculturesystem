from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from django.db.models import Q, Sum, Count
from django.utils import timezone
import uuid

from .models import Produce, Order, Message, Payment, Delivery
from .serializers import (
    ProduceSerializer, OrderSerializer, MessageSerializer, 
    PaymentSerializer, DeliverySerializer
)
User = get_user_model()


def _load_price_insight_service():
    try:
        from .price_ai import get_price_insight_service
        return get_price_insight_service(), None
    except Exception as exc:
        return None, Response(
            {
                'error': (
                    'Price intelligence is unavailable. '
                    'Ensure backend dependencies are installed and the presaved model artifact is deployed.'
                ),
                'details': str(exc),
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )


class ProduceViewSet(viewsets.ModelViewSet):
    """Produce listings for farmers"""
    serializer_class = ProduceSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.role == 'farmer':
            return Produce.objects.filter(farmer=user)
        else:
            return Produce.objects.filter(is_available=True)
    
    def perform_create(self, serializer):
        serializer.save(farmer=self.request.user)


class OrderViewSet(viewsets.ModelViewSet):
    """Order management for buyers and sellers"""
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.role == 'farmer':
            return Order.objects.filter(seller=user)
        else:
            return Order.objects.filter(buyer=user)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    def perform_create(self, serializer):
        serializer.save(order_number=self._generate_order_number())

    def _generate_order_number(self):
        timestamp = timezone.now().strftime('%Y%m%d%H%M%S')
        suffix = uuid.uuid4().hex[:6].upper()
        return f'ORD-{timestamp}-{suffix}'
    
    @action(detail=True, methods=['patch'])
    def update_status(self, request, pk=None):
        """Update order status (confirm, deliver, cancel)"""
        order = self.get_object()
        new_status = request.data.get('status')
        
        if new_status in ['confirmed', 'delivered', 'cancelled']:
            if (request.user.role == 'farmer' and order.seller == request.user) or \
               (request.user.role == 'buyer' and order.buyer == request.user):
                order.status = new_status
                order.save()
                
                # Create payment record if order is delivered
                if new_status == 'delivered' and order.payment_status == 'pending':
                    Payment.objects.create(
                        user=order.seller,
                        order=order,
                        type='earning',
                        amount=order.total_amount,
                        status='completed',
                        payment_method='system',
                        description=f'Payment for order {order.order_number}',
                        processed_at=timezone.now()
                    )
                    order.payment_status = 'paid'
                    order.save()
                
                return Response({'status': 'updated'})
        
        return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)


class MessageViewSet(viewsets.ModelViewSet):
    """Messaging system"""
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        return Message.objects.filter(
            Q(sender=user) | Q(recipient=user)
        ).distinct()
    
    def perform_create(self, serializer):
        serializer.save(sender=self.request.user)

    def _serialize_contact(self, contact):
        profile = getattr(contact, 'profile', None)
        display_name = getattr(profile, 'display_name', '') if profile else ''
        full_name = contact.get_full_name().strip()
        return {
            'id': contact.id,
            'display_name': display_name,
            'name': display_name or full_name or contact.email or contact.phone or f'User {contact.id}',
            'email': contact.email,
            'phone': contact.phone,
            'role': contact.role,
        }
    
    @action(detail=False, methods=['get'])
    def conversations(self, request):
        """Get a summary of each conversation for the current user."""
        user = request.user
        message_list = Message.objects.filter(
            Q(sender=user) | Q(recipient=user)
        ).select_related('sender', 'recipient', 'order_related').order_by('-created_at')

        conversations = []
        seen_contacts = set()

        for message in message_list:
            other_user = message.recipient if message.sender_id == user.id else message.sender
            if other_user.id in seen_contacts:
                continue

            seen_contacts.add(other_user.id)
            unread_count = Message.objects.filter(
                sender=other_user,
                recipient=user,
                is_read=False
            ).count()

            conversations.append({
                'id': other_user.id,
                'contact': self._serialize_contact(other_user),
                'last_message': message.content,
                'last_message_at': message.created_at,
                'unread_count': unread_count,
                'order_number': message.order_related.order_number if message.order_related else None,
            })

        return Response(conversations)

    @action(detail=False, methods=['get'])
    def contacts(self, request):
        """List potential contacts for starting a new conversation."""
        user = request.user
        query = request.query_params.get('q', '').strip()
        queryset = User.objects.exclude(id=user.id)

        if user.role == 'farmer':
            queryset = queryset.filter(role='buyer')
        elif user.role == 'buyer':
            queryset = queryset.filter(role='farmer')

        if query:
            queryset = queryset.filter(
                Q(email__icontains=query) |
                Q(phone__icontains=query) |
                Q(first_name__icontains=query) |
                Q(last_name__icontains=query) |
                Q(profile__display_name__icontains=query)
            )

        queryset = queryset.select_related('profile').order_by('first_name', 'last_name', 'email')[:20]
        return Response([self._serialize_contact(contact) for contact in queryset])
    
    @action(detail=False, methods=['post'])
    def send_message(self, request):
        """Send a new message"""
        recipient_id = request.data.get('recipient_id')
        recipient_email = request.data.get('recipient_email')
        recipient_phone = request.data.get('recipient_phone')
        content = request.data.get('content')
        order_id = request.data.get('order_id')

        if not content:
            return Response({'error': 'Message content is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            if recipient_id:
                recipient = User.objects.get(id=recipient_id)
            elif recipient_email:
                recipient = User.objects.get(email=recipient_email)
            elif recipient_phone:
                recipient = User.objects.get(phone=recipient_phone)
            else:
                return Response({'error': 'Recipient is required'}, status=status.HTTP_400_BAD_REQUEST)

            order = Order.objects.filter(id=order_id).first() if order_id else None
            message = Message.objects.create(
                sender=request.user,
                recipient=recipient,
                content=content,
                order_related=order,
            )
            return Response(MessageSerializer(message).data, status=status.HTTP_201_CREATED)
        except User.DoesNotExist:
            return Response({'error': 'Recipient not found'}, status=status.HTTP_404_NOT_FOUND)


class PaymentViewSet(viewsets.ModelViewSet):
    """Payment and earnings tracking"""
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Payment.objects.filter(user=self.request.user)
    
    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get payment summary for user"""
        user = request.user
        payments = Payment.objects.filter(user=user)
        
        earnings = payments.filter(type='earning', status='completed').aggregate(
            total=Sum('amount'),
            count=Count('id')
        )
        
        pending = payments.filter(status='pending').aggregate(
            total=Sum('amount')
        )
        
        return Response({
            'total_earnings': earnings['total'] or 0,
            'completed_orders': earnings['count'] or 0,
            'pending_payments': pending['total'] or 0,
            'available_balance': earnings['total'] or 0,
            'payment_success_rate': 95.5  # Mock calculation
        })
    
    @action(detail=False, methods=['post'])
    def request_withdrawal(self, request):
        """Request withdrawal"""
        amount = request.data.get('amount')
        method = request.data.get('method')
        account_details = str(request.data.get('account_details', '')).strip()

        if amount and method and account_details:
            if not account_details.isdigit():
                return Response({'error': 'Account details must contain numerals only'}, status=status.HTTP_400_BAD_REQUEST)

            withdrawal = Payment.objects.create(
                user=request.user,
                type='withdrawal',
                amount=-abs(float(amount)),
                status='pending',
                payment_method=method,
                description=f'Withdrawal request - {method} ({account_details})',
                transaction_id=f'WTH-{timezone.now().strftime("%Y%m%d%H%M%S")}'
            )
            return Response(PaymentSerializer(withdrawal).data, status=status.HTTP_201_CREATED)
        
        return Response({'error': 'Missing required fields'}, status=status.HTTP_400_BAD_REQUEST)


class DeliveryViewSet(viewsets.ModelViewSet):
    """Delivery management"""
    serializer_class = DeliverySerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.role == 'farmer':
            # Farmers see deliveries for their orders
            return Delivery.objects.filter(order__seller=user)
        else:
            # Buyers see deliveries for their orders
            return Delivery.objects.filter(order__buyer=user)


class PriceInsightViewSet(viewsets.ViewSet):
    """AI-powered price insights"""
    permission_classes = [permissions.IsAuthenticated]

    def list(self, request):
        service, error_response = _load_price_insight_service()
        if error_response:
            return error_response
        produce_name = request.query_params.get('produce', 'all')
        province = request.query_params.get('province', 'all')
        return Response(service.generate_insights(produce_name=produce_name, province=province))
    
    @action(detail=False, methods=['get'])
    def recommendations(self, request):
        """Get AI recommendations driven by the Zimbabwe price dataset."""
        service, error_response = _load_price_insight_service()
        if error_response:
            return error_response
        produce_name = request.query_params.get('produce', 'all')
        province = request.query_params.get('province', 'all')
        return Response(service.generate_recommendations(produce_name=produce_name, province=province))
    
    @action(detail=False, methods=['get'])
    def market_trends(self, request):
        """Get market trends data"""
        service, error_response = _load_price_insight_service()
        if error_response:
            return error_response
        produce = request.query_params.get('produce', 'all')
        time_range = request.query_params.get('time_range', '30days')
        province = request.query_params.get('province', 'all')
        forecast_days = request.query_params.get('forecast_days', 7)
        trends = service.generate_projected_trends(
            produce_name=produce,
            time_range=time_range,
            province=province,
            forecast_days=forecast_days,
        )
        return Response({'trends': trends, 'evaluation': service.evaluation})

    @action(detail=False, methods=['get'])
    def evaluation(self, request):
        """Return training, validation, and prototype-evaluation metadata."""
        service, error_response = _load_price_insight_service()
        if error_response:
            return error_response
        return Response(service.evaluation_payload())
