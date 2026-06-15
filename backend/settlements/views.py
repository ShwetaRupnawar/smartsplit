"""
Settlement views
================

POST   /api/settlements/generate/<group_id>/
    Run the min-cash-flow algorithm on the group's expenses and return
    an optimised list of transactions.  Also persists a SettlementSnapshot
    and individual Settlement rows for tracking.

GET    /api/settlements/group/<group_id>/
    List all Settlement rows for a group (with optional ?status= filter).

GET    /api/settlements/history/<group_id>/
    List all historical SettlementSnapshot records for a group.

PATCH  /api/settlements/<pk>/mark-paid/
    Mark a single settlement transaction as paid.
"""
from decimal import Decimal
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from groups.models import Group, GroupMember
from expenses.models import Expense
from notifications.utils import notify_user

from .algorithm import compute_settlements
from .models import Settlement, SettlementSnapshot
from .serializers import (
    SettlementSerializer,
    MarkPaidSerializer,
    SettlementSnapshotSerializer,
)


def _assert_member(group_id, user):
    """Raise 403-style ValueError if user is not a group member."""
    if not GroupMember.objects.filter(group_id=group_id, user=user).exists():
        raise PermissionError("You are not a member of this group.")


# ── Generate settlements ──────────────────────────────────────────────────────

class GenerateSettlementView(APIView):
    """
    POST /api/settlements/generate/<group_id>/

    Runs the min-cash-flow algorithm over ALL expenses in the group and
    returns the optimised settlement plan.

    Side-effects
    ------------
    * Deletes any existing *pending* Settlement rows for the group
      (a new generation supersedes the old one).
    * Creates fresh Settlement rows for each transaction.
    * Saves a SettlementSnapshot for history / auditing.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, group_id):
        # ── Auth check ────────────────────────────────────────────────────────
        try:
            _assert_member(group_id, request.user)
        except PermissionError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_403_FORBIDDEN)

        group = Group.objects.get(pk=group_id)

        # Fetch all group members to initialize their expenses to 0.
        # This ensures members who haven't logged any expense are still included
        # in the settlement calculation (they owe their fair share).
        members = GroupMember.objects.filter(group=group).select_related("user")
        member_expenses = {
            str(m.user.id): {
                "paid_by_id": str(m.user.id),
                "paid_by_name": m.user.name,
                "amount": Decimal("0.00"),
            }
            for m in members
        }

        # ── Fetch expenses ────────────────────────────────────────────────────
        expenses_qs = (
            Expense.objects
            .filter(group=group)
            .select_related("paid_by")
            .values("paid_by_id", "paid_by__name", "amount")
        )

        for e in expenses_qs:
            uid = str(e["paid_by_id"])
            if uid in member_expenses:
                member_expenses[uid]["amount"] += e["amount"]
            else:
                member_expenses[uid] = {
                    "paid_by_id": uid,
                    "paid_by_name": e["paid_by__name"],
                    "amount": e["amount"],
                }

        expense_data = list(member_expenses.values())

        # If there are no actual expenses logged at all
        if not expenses_qs.exists():
            return Response(
                {"detail": "No expenses recorded in this group yet."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ── Run algorithm ─────────────────────────────────────────────────────
        transactions = compute_settlements(expense_data)
        total = sum(Decimal(str(e["amount"])) for e in expense_data)

        # ── Persist results ───────────────────────────────────────────────────
        # Remove stale pending settlements so the group always has a fresh plan
        Settlement.objects.filter(group=group, status=Settlement.STATUS_PENDING).delete()

        new_settlements = []
        for txn in transactions:
            s = Settlement(
                group=group,
                from_user_id=txn["from_user_id"],
                to_user_id=txn["to_user_id"],
                amount=Decimal(txn["amount"]),
            )
            new_settlements.append(s)
        Settlement.objects.bulk_create(new_settlements)

        snapshot = SettlementSnapshot.objects.create(
            group=group,
            generated_by=request.user,
            total_expenses=total,
            num_transactions=len(transactions),
            payload=transactions,
        )

        # Log to group activity feed
        from groups.utils import log_activity
        log_activity(
            group=group,
            user=request.user,
            activity_type="settlement_generated",
            message=f"Settlement plan generated by {request.user.name} (total group spend: ₹{total})",
        )

        # ── Notify debtors ────────────────────────────────────────────────────
        for txn in transactions:
            notify_user(
                user_id=txn["from_user_id"],
                message=(
                    f"New settlement plan for '{group.name}': "
                    f"you owe ₹{txn['amount']} to {txn['to_user_name']}."
                ),
                group=group,
            )

        return Response(
            {
                "snapshot_id": str(snapshot.id),
                "group_id": str(group.id),
                "total_expenses": str(total),
                "num_transactions": len(transactions),
                "transactions": transactions,
            },
            status=status.HTTP_200_OK,
        )


# ── List settlements for a group ──────────────────────────────────────────────

class ListGroupSettlementsView(generics.ListAPIView):
    """
    GET /api/settlements/group/<group_id>/
    Optional query param: ?status=pending|paid
    """
    serializer_class = SettlementSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        group_id = self.kwargs["group_id"]
        if not GroupMember.objects.filter(group_id=group_id, user=self.request.user).exists():
            return Settlement.objects.none()

        qs = (
            Settlement.objects
            .filter(group_id=group_id)
            .select_related("from_user", "to_user", "group")
        )

        status_filter = self.request.query_params.get("status")
        if status_filter in (Settlement.STATUS_PENDING, Settlement.STATUS_PAID):
            qs = qs.filter(status=status_filter)

        return qs


# ── Settlement history (snapshots) ────────────────────────────────────────────

class SettlementHistoryView(generics.ListAPIView):
    """GET /api/settlements/history/<group_id>/"""
    serializer_class = SettlementSnapshotSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        group_id = self.kwargs["group_id"]
        if not GroupMember.objects.filter(group_id=group_id, user=self.request.user).exists():
            return SettlementSnapshot.objects.none()
        return SettlementSnapshot.objects.filter(group_id=group_id).select_related("generated_by")


# ── Mark a settlement as paid ─────────────────────────────────────────────────

class MarkPaidView(APIView):
    """PATCH /api/settlements/<pk>/mark-paid/"""
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        try:
            settlement = Settlement.objects.select_related("from_user", "to_user", "group").get(pk=pk)
        except Settlement.DoesNotExist:
            return Response({"detail": "Settlement not found."}, status=status.HTTP_404_NOT_FOUND)

        # Only the debtor (from_user) or group members can mark paid
        if not GroupMember.objects.filter(group=settlement.group, user=request.user).exists():
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)

        if settlement.status == Settlement.STATUS_PAID:
            return Response({"detail": "Already marked as paid."}, status=status.HTTP_400_BAD_REQUEST)

        settlement.status = Settlement.STATUS_PAID
        settlement.paid_at = timezone.now()
        settlement.save(update_fields=["status", "paid_at", "updated_at"])

        # Notify the creditor
        notify_user(
            user_id=str(settlement.to_user_id),
            message=(
                f"{settlement.from_user.name} marked their payment of "
                f"₹{settlement.amount} to you as paid in '{settlement.group.name}'."
            ),
            group=settlement.group,
        )

        return Response(SettlementSerializer(settlement).data)