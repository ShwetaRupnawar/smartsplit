from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from users.models import User
from groups.models import Group, GroupMember, Activity
from expenses.models import Expense

class GroupFeaturesTests(APITestCase):
    def setUp(self):
        self.alice = User.objects.create_user(
            name="Alice", email="alice@test.com", password="pass1234"
        )
        self.bob = User.objects.create_user(
            name="Bob", email="bob@test.com", password="pass1234"
        )
        self.group = Group.objects.create(name="Vacation", created_by=self.alice)
        GroupMember.objects.create(
            group=self.group, user=self.alice, role=GroupMember.ROLE_ADMIN
        )
        GroupMember.objects.create(
            group=self.group, user=self.bob, role=GroupMember.ROLE_MEMBER
        )

    def test_profile_update_email_success(self):
        self.client.force_authenticate(user=self.alice)
        url = reverse("profile")
        res = self.client.patch(url, {"email": "alice_new@test.com", "name": "Alice New"})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["email"], "alice_new@test.com")
        self.assertEqual(res.data["name"], "Alice New")

        self.alice.refresh_from_db()
        self.assertEqual(self.alice.email, "alice_new@test.com")

    def test_group_balances_calculation(self):
        # Alice paid 60
        Expense.objects.create(
            group=self.group,
            paid_by=self.alice,
            title="Dinner",
            amount=60.00,
            category="food"
        )
        # Total spend: 60. Fair share: 30.
        # Alice net balance: 60 - 30 = +30.
        # Bob net balance: 0 - 30 = -30.

        self.client.force_authenticate(user=self.alice)
        url = reverse("group-balances", kwargs={"group_id": self.group.id})
        res = self.client.get(url)

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["total_spend"], "60.00")
        self.assertEqual(res.data["per_user_spend"], "30.00")
        
        # Verify balances list
        balances = {b["user"]["id"]: b for b in res.data["balances"]}
        self.assertEqual(balances[str(self.alice.id)]["total_paid"], "60.00")
        self.assertEqual(balances[str(self.alice.id)]["net_balance"], "30.00")
        self.assertEqual(balances[str(self.bob.id)]["total_paid"], "0.00")
        self.assertEqual(balances[str(self.bob.id)]["net_balance"], "-30.00")

    def test_group_activities_feed(self):
        self.client.force_authenticate(user=self.alice)
        
        # 1. Log an expense
        self.client.post(
            reverse("add-expense"),
            {
                "group_id": str(self.group.id),
                "title": "Hotel",
                "amount": 100.00,
                "category": "lodging"
            }
        )

        # Verify activity was created
        url = reverse("group-activities", kwargs={"group_id": self.group.id})
        res = self.client.get(url)

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data["results"]), 1)
        activity = res.data["results"][0]
        self.assertEqual(activity["activity_type"], Activity.ACTIVITY_EXPENSE_ADDED)
        self.assertIn("paid ₹100.00", activity["message"])
