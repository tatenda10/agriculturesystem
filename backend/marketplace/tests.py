from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from marketplace.models import Delivery, Order, Produce


User = get_user_model()


class PriceInsightApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="farmer@example.com",
            password="testpass123",
            role="farmer",
        )
        self.client.force_authenticate(self.user)

    def test_price_insights_endpoint_returns_band_predictions(self):
        response = self.client.get("/api/price-insights/")

        self.assertEqual(response.status_code, 200)
        self.assertGreater(len(response.data), 0)
        first_item = response.data[0]
        self.assertIn("prediction_bands", first_item)
        self.assertIn("produce_name", first_item)
        self.assertIn("suggested_price", first_item)

    def test_recommendations_endpoint_returns_data_driven_guidance(self):
        response = self.client.get("/api/price-insights/recommendations/")

        self.assertEqual(response.status_code, 200)
        self.assertGreater(len(response.data), 0)
        self.assertIn("prediction_bands", response.data[0])
        self.assertIn("action", response.data[0])

    def test_evaluation_endpoint_reports_model_beats_baseline(self):
        response = self.client.get("/api/price-insights/evaluation/")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["hypothesis_test"]["baseline_outperformed"])
        self.assertTrue(response.data["target_thresholds"]["mae_under_0_10"])
        self.assertTrue(response.data["target_thresholds"]["r2_at_least_0_70"])

    def test_market_trends_supports_province_and_forecast_days(self):
        response = self.client.get(
            "/api/price-insights/market_trends/?produce=Tomatoes&province=Harare&time_range=30days&forecast_days=5"
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("Tomatoes", response.data["trends"])
        tomato_series = response.data["trends"]["Tomatoes"]
        self.assertGreater(len(tomato_series), 0)
        self.assertTrue(any(point.get("is_forecast") for point in tomato_series))


class PriceInsightServiceTests(APITestCase):
    def test_random_forest_meets_dissertation_thresholds(self):
        from marketplace.price_ai import get_price_insight_service

        service = get_price_insight_service()
        evaluation = service.evaluation

        self.assertLess(evaluation["random_forest"]["mae"], 0.10)
        self.assertGreaterEqual(evaluation["random_forest"]["r2"], 0.70)
        self.assertLess(
            evaluation["random_forest"]["mae"],
            evaluation["baseline_mean_estimator"]["mae"],
        )
        self.assertGreater(
            evaluation["random_forest"]["r2"],
            evaluation["baseline_mean_estimator"]["r2"],
        )


class DeliveryValidationTests(APITestCase):
    def setUp(self):
        self.farmer = User.objects.create_user(
            email="grower@example.com",
            password="testpass123",
            role="farmer",
        )
        self.buyer = User.objects.create_user(
            email="buyer@example.com",
            password="testpass123",
            role="buyer",
        )
        self.produce = Produce.objects.create(
            name="Tomatoes",
            category="Vegetables",
            quantity="30.00",
            unit="kg",
            price_per_unit="2.50",
            location="Mbare",
            province="Harare",
            district="Harare",
            farmer=self.farmer,
        )
        self.order = Order.objects.create(
            order_number="ORD-TEST-001",
            buyer=self.buyer,
            seller=self.farmer,
            produce=self.produce,
            quantity="10.00",
            unit_price="2.50",
            total_amount="25.00",
            status=Order.Status.CONFIRMED,
            delivery_address="12 Market Road",
            delivery_date="2026-05-20",
        )

    def test_delivery_create_strips_phone_to_digits(self):
        self.client.force_authenticate(self.farmer)

        response = self.client.post(
            "/api/deliveries/",
            {
                "order": self.order.id,
                "pickup_location": "Farm gate",
                "dropoff_location": "Buyer warehouse",
                "driver_name": "Tawanda",
                "driver_phone": "+263 77 123 4567",
                "status": "scheduled",
                "scheduled_date": "2026-05-19T10:30:00Z",
                "notes": "Handle carefully",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["driver_phone"], "263771234567")
        self.assertTrue(Delivery.objects.filter(order=self.order).exists())

    def test_delivery_requires_confirmed_order(self):
        self.client.force_authenticate(self.farmer)
        self.order.status = Order.Status.PENDING
        self.order.save(update_fields=["status"])

        response = self.client.post(
            "/api/deliveries/",
            {
                "order": self.order.id,
                "pickup_location": "Farm gate",
                "dropoff_location": "Buyer warehouse",
                "driver_phone": "0771234567",
                "status": "scheduled",
                "scheduled_date": "2026-05-19T10:30:00Z",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("confirmed orders", str(response.data["order"][0]).lower())
