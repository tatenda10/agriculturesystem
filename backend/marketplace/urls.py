from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    ProduceViewSet, OrderViewSet, MessageViewSet, 
    PaymentViewSet, DeliveryViewSet, PriceInsightViewSet
)

router = DefaultRouter()
router.register(r'produce', ProduceViewSet, basename='produce')
router.register(r'orders', OrderViewSet, basename='order')
router.register(r'messages', MessageViewSet, basename='message')
router.register(r'payments', PaymentViewSet, basename='payment')
router.register(r'deliveries', DeliveryViewSet, basename='delivery')
router.register(r'price-insights', PriceInsightViewSet, basename='price-insight')

urlpatterns = [
    path('', include(router.urls)),
]
