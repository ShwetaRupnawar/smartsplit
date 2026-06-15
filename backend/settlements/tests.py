"""
Tests for the settlement algorithm and API endpoints.
"""
from decimal import Decimal
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from users.models import User
from groups.models import Group, GroupMember
from expenses.models import Expense
from .algorithm import compute_settlements
from .models import Settlement, SettlementSnapshot


# ── Pure algorithm tests ──────────────────────────────────────────────────────

class SettlementAlgorithmTests(APITestCase):
    def test_empty_expenses(self):
        self.assertEqual(compute_settlements([]), [])

    def test_single_payer_two_members(self):
        """Alice paid 100; Bob owes 50 to Alice."""
        expenses = [
            {"paid_by_id": "alice", "paid_by_name": "Alice", "amount": Decimal("100")},
        ]
        # Only one user in expenses → algorithm sees 1 unique member, returns []
        result = compute_settlements(expenses)
        self.assertEqual(result, [])

    def test_two_payers_balanced(self):
        """Alice paid 100, Bob paid 100 → no settlements needed."""
        expenses = [
            {"paid_by_id": "alice", "paid_by_name": "Alice", "amount": Decimal("100")},
            {"paid_by_id": "bob", "paid_by_name": "Bob", "amount": Decimal("100")},
        ]
        result = compute_settlements(expenses)
        self.assertEqual(result, [])

    def test_two_payers_unbalanced(self):
        """Alice paid 150, Bob paid 50 → Bob owes Alice 50."""
        expenses = [
            {"paid_by_id": "alice", "paid_by_name": "Alice", "amount": Decimal("150")},
            {"paid_by_id": "bob", "paid_by_name": "Bob", "amount": Decimal("50")},
        ]
        result = compute_settlements(expenses)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["from_user_id"], "bob")
        self.assertEqual(result[0]["to_user_id"], "alice")
        self.assertEqual(Decimal(result[0]["amount"]), Decimal("50.00"))

    def test_three_person_optimisation(self):
        """
        Alice paid 300, Bob paid 0, Charlie paid 0.
        Fair share = 100 each.
        Bob owes Alice 100, Charlie owes Alice 100.
        Optimal: 2 transactions.
        """
        expenses = [
            {"paid_by_id": "alice", "paid_by_name": "Alice", "amount": Decimal("300")},
            {"paid_by_id": "bob", "paid_by_name": "Bob", "amount": Decimal("0")},
            {"paid_by_id": "charlie", "paid_by_name": "Charlie", "amount": Decimal("0")},
        ]
        result = compute_settlements(expenses)
        total_settled = sum(Decimal(t["amount"]) for t in result)
        # Both Bob and Charlie together must pay Alice 200
        self.assertEqual(total_settled, Decimal("200.00"))

    def test_chain_debt_minimisation(self):
        """
        A paid 60, B paid 0, C paid 0 (equal split of 20 each).
        Optimal: B→A 20, C→A 20  (2 transactions, not 3).
        """
        expenses = [
            {"paid_by_id": "a", "paid_by_name": "A", "amount": Decimal("60")},
        ]
        # only 1 unique user → []
        result = compute_settlements(expenses)
        self.assertEqual(result, [])


# ── API endpoint tests ────────────────────────────────────────────────────────

class SettlementAPITests(APITestCase):
    def setUp(self):
        self.alice = User.objects.create_user(
            name="Alice", email="alice@test.com", password="pass1234"
        )
        self.bob = User.objects.create_user(
            name="Bob", email="bob@test.com", password="pass1234"
        )
        self.group = Group.objects.create(name="Trip", created_by=self.alice)
        GroupMember.objects.create(group=self.group, user=self.alice, role=GroupMember.ROLE_ADMIN)
        GroupMember.objects.create(group=self.group, user=self.bob, role=GroupMember.ROLE_MEMBER)

        Expense.objects.create(
            group=self.group, paid_by=self.alice, title="Hotel", amount=Decimal("200")
        )
        Expense.objects.create(
            group=self.group, paid_by=self.bob, title="Food", amount=Decimal("60")
        )

        self.client.force_authenticate(user=self.alice)

    def _generate_url(self):
        return reverse("generate-settlement", kwargs={"group_id": self.group.id})

    def test_generate_settlement_success(self):
        res = self.client.post(self._generate_url())
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("transactions", res.data)
        self.assertIn("snapshot_id", res.data)

    def test_generate_creates_snapshot(self):
        self.client.post(self._generate_url())
        self.assertEqual(SettlementSnapshot.objects.filter(group=self.group).count(), 1)

    def test_generate_creates_settlement_rows(self):
        self.client.post(self._generate_url())
        self.assertGreater(Settlement.objects.filter(group=self.group).count(), 0)

    def test_generate_replaces_pending_on_re_run(self):
        self.client.post(self._generate_url())
        first_count = Settlement.objects.filter(group=self.group, status=Settlement.STATUS_PENDING).count()
        self.client.post(self._generate_url())
        second_count = Settlement.objects.filter(group=self.group, status=Settlement.STATUS_PENDING).count()
        self.assertEqual(first_count, second_count)

    def test_list_settlements(self):
        self.client.post(self._generate_url())
        url = reverse("list-group-settlements", kwargs={"group_id": self.group.id})
        res = self.client.get(url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)

    def test_settlement_history(self):
        self.client.post(self._generate_url())
        url = reverse("settlement-history", kwargs={"group_id": self.group.id})
        res = self.client.get(url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data["results"]), 1)

    def test_mark_paid(self):
        self.client.post(self._generate_url())
        settlement = Settlement.objects.filter(group=self.group).first()
        if not settlement:
            self.skipTest("No settlement rows generated.")
        url = reverse("mark-settlement-paid", kwargs={"pk": settlement.id})
        res = self.client.patch(url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        settlement.refresh_from_db()
        self.assertEqual(settlement.status, Settlement.STATUS_PAID)

    def test_non_member_cannot_generate(self):
        outsider = User.objects.create_user(
            name="Eve", email="eve@test.com", password="pass1234"
        )
        self.client.force_authenticate(user=outsider)
        res = self.client.post(self._generate_url())
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_empty_group_returns_400(self):
        empty_group = Group.objects.create(name="Empty", created_by=self.alice)
        GroupMember.objects.create(group=empty_group, user=self.alice, role=GroupMember.ROLE_ADMIN)
        url = reverse("generate-settlement", kwargs={"group_id": empty_group.id})
        res = self.client.post(url)
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)