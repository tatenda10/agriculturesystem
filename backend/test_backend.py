#!/usr/bin/env python3
"""
Test script to verify backend API endpoints are working
"""

import os
import sys
import requests
import json
from datetime import datetime

# API base URL
BASE_URL = "http://localhost:8080/api"

def test_api_endpoints():
    """Test all API endpoints"""
    print("🧪 Testing Zimbabwe Agricultural Market Backend API")
    print("=" * 60)
    
    # Test API root
    try:
        response = requests.get(f"{BASE_URL.replace('/api', '')}/")
        if response.status_code == 200:
            print("✅ API Root: OK")
            print(f"   Response: {response.json()}")
        else:
            print(f"❌ API Root: Failed ({response.status_code})")
    except Exception as e:
        print(f"❌ API Root: Error - {e}")
    
    print()
    
    # Test authentication endpoints
    print("🔐 Testing Authentication Endpoints:")
    
    # Test registration
    try:
        register_data = {
            "email": "testfarmer@example.com",
            "password": "testpass123",
            "role": "farmer",
            "display_name": "Test Farmer",
            "location": "Harare",
            "province": "Harare",
            "district": "Harare Central"
        }
        response = requests.post(f"{BASE_URL}/auth/register/", json=register_data)
        if response.status_code == 201:
            print("✅ Registration: OK")
            tokens = response.json()
            access_token = tokens.get('access')
        else:
            print(f"❌ Registration: Failed ({response.status_code})")
            print(f"   Response: {response.text}")
            access_token = None
    except Exception as e:
        print(f"❌ Registration: Error - {e}")
        access_token = None
    
    # Test login
    try:
        login_data = {"email": "testfarmer@example.com", "password": "testpass123"}
        response = requests.post(f"{BASE_URL}/auth/login/", json=login_data)
        if response.status_code == 200:
            print("✅ Login: OK")
            tokens = response.json()
            access_token = tokens.get('access')
        else:
            print(f"❌ Login: Failed ({response.status_code})")
            access_token = None
    except Exception as e:
        print(f"❌ Login: Error - {e}")
    
    print()
    
    # Test marketplace endpoints (with authentication)
    if access_token:
        headers = {"Authorization": f"Bearer {access_token}"}
        
        print("🏪 Testing Marketplace Endpoints:")
        
        # Test produce listing
        try:
            response = requests.get(f"{BASE_URL}/produce/", headers=headers)
            if response.status_code == 200:
                print("✅ Produce List: OK")
                produce_data = response.json()
                print(f"   Found {len(produce_data)} produce items")
            else:
                print(f"❌ Produce List: Failed ({response.status_code})")
        except Exception as e:
            print(f"❌ Produce List: Error - {e}")
        
        # Test orders
        try:
            response = requests.get(f"{BASE_URL}/orders/", headers=headers)
            if response.status_code == 200:
                print("✅ Orders List: OK")
                orders_data = response.json()
                print(f"   Found {len(orders_data)} orders")
            else:
                print(f"❌ Orders List: Failed ({response.status_code})")
        except Exception as e:
            print(f"❌ Orders List: Error - {e}")
        
        # Test messages
        try:
            response = requests.get(f"{BASE_URL}/messages/", headers=headers)
            if response.status_code == 200:
                print("✅ Messages List: OK")
                messages_data = response.json()
                print(f"   Found {len(messages_data)} messages")
            else:
                print(f"❌ Messages List: Failed ({response.status_code})")
        except Exception as e:
            print(f"❌ Messages List: Error - {e}")
        
        # Test payments
        try:
            response = requests.get(f"{BASE_URL}/payments/", headers=headers)
            if response.status_code == 200:
                print("✅ Payments List: OK")
                payments_data = response.json()
                print(f"   Found {len(payments_data)} payments")
            else:
                print(f"❌ Payments List: Failed ({response.status_code})")
        except Exception as e:
            print(f"❌ Payments List: Error - {e}")
        
        # Test price insights
        try:
            response = requests.get(f"{BASE_URL}/price-insights/", headers=headers)
            if response.status_code == 200:
                print("✅ Price Insights: OK")
                insights_data = response.json()
                print(f"   Found {len(insights_data)} insights")
            else:
                print(f"❌ Price Insights: Failed ({response.status_code})")
        except Exception as e:
            print(f"❌ Price Insights: Error - {e}")
        
        # Test deliveries
        try:
            response = requests.get(f"{BASE_URL}/deliveries/", headers=headers)
            if response.status_code == 200:
                print("✅ Deliveries List: OK")
                deliveries_data = response.json()
                print(f"   Found {len(deliveries_data)} deliveries")
            else:
                print(f"❌ Deliveries List: Failed ({response.status_code})")
        except Exception as e:
            print(f"❌ Deliveries List: Error - {e}")
    
    else:
        print("⚠️  Skipping marketplace tests (no authentication token)")
    
    print()
    print("🎯 Backend API Test Complete!")
    print("=" * 60)

if __name__ == "__main__":
    test_api_endpoints()
