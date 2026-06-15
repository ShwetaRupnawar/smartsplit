from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from users.models import User
from groups.models import Group
from .models import Notification
from .utils import notify_user

class NotificationTests(APITestCase):
    def setUp(self):
        self.alice = User.objects.create_user(
            name="Alice", email="alice@test.com", password="pass1234"
        )
        self.bob = User.objects.create_user(
            name="Bob", email="bob@test.com", password="pass1234"
        )
        self.group = Group.objects.create(name="Trip", created_by=self.alice)

    def test_notify_user_creates_database_record(self):
        notification = notify_user(
            user_id=self.alice.id,
            message="Test notification",
            group=self.group
        )
        self.assertIsNotNone(notification)
        self.assertEqual(Notification.objects.filter(user=self.alice).count(), 1)
        db_notif = Notification.objects.first()
        self.assertEqual(db_notif.message, "Test notification")
        self.assertEqual(db_notif.group, self.group)
        self.assertFalse(db_notif.is_read)

    def test_list_notifications_requires_auth(self):
        url = reverse("list-notifications")
        res = self.client.get(url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_list_notifications_only_returns_own(self):
        # Alice's notification
        notify_user(user_id=self.alice.id, message="Alice's alert", group=self.group)
        # Bob's notification
        notify_user(user_id=self.bob.id, message="Bob's alert", group=self.group)

        self.client.force_authenticate(user=self.alice)
        url = reverse("list-notifications")
        res = self.client.get(url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        # Should only return 1 notification (Alice's)
        self.assertEqual(len(res.data["results"]), 1)
        self.assertEqual(res.data["results"][0]["message"], "Alice's alert")

    def test_mark_notification_as_read(self):
        notif = notify_user(user_id=self.alice.id, message="Read me", group=self.group)
        self.client.force_authenticate(user=self.alice)
        
        url = reverse("mark-notification-read", kwargs={"pk": notif.id})
        res = self.client.patch(url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data["is_read"])
        
        notif.refresh_from_db()
        self.assertTrue(notif.is_read)

    def test_mark_other_user_notification_read_fails(self):
        # Bob's notification
        notif = notify_user(user_id=self.bob.id, message="Bob's alert", group=self.group)
        self.client.force_authenticate(user=self.alice)
        
        url = reverse("mark-notification-read", kwargs={"pk": notif.id})
        res = self.client.patch(url)
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    def test_mark_all_read(self):
        notify_user(user_id=self.alice.id, message="Notif 1", group=self.group)
        notify_user(user_id=self.alice.id, message="Notif 2", group=self.group)
        
        self.client.force_authenticate(user=self.alice)
        url = reverse("mark-all-notifications-read")
        res = self.client.post(url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        
        unread_count = Notification.objects.filter(user=self.alice, is_read=False).count()
        self.assertEqual(unread_count, 0)
