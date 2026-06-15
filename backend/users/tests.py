from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from .models import User


class UserAuthTests(APITestCase):
    def setUp(self):
        self.register_url = reverse("register")
        self.login_url = reverse("login")
        self.profile_url = reverse("profile")
        self.user_data = {
            "name": "Alice",
            "email": "alice@example.com",
            "password": "StrongPass123",
        }

    # ── Registration ──────────────────────────────────────────────────────────

    def test_register_success(self):
        res = self.client.post(self.register_url, self.user_data)
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

    def test_register_duplicate_email(self):
        self.client.post(self.register_url, self.user_data)
        res = self.client.post(self.register_url, self.user_data)
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_weak_password(self):
        data = {**self.user_data, "password": "123"}
        res = self.client.post(self.register_url, data)
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    # ── Login ─────────────────────────────────────────────────────────────────

    def test_login_success(self):
        User.objects.create_user(**self.user_data)
        res = self.client.post(
            self.login_url,
            {"email": self.user_data["email"], "password": self.user_data["password"]},
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)

    def test_login_wrong_password(self):
        User.objects.create_user(**self.user_data)
        res = self.client.post(
            self.login_url,
            {"email": self.user_data["email"], "password": "wrongpassword"},
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    # ── Profile ───────────────────────────────────────────────────────────────

    def test_profile_requires_auth(self):
        res = self.client.get(self.profile_url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_profile_authenticated(self):
        User.objects.create_user(**self.user_data)
        login_res = self.client.post(
            self.login_url,
            {"email": self.user_data["email"], "password": self.user_data["password"]},
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")
        res = self.client.get(self.profile_url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["email"], self.user_data["email"])