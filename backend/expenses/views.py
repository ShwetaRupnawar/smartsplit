from django.db.models import Count
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied

from groups.models import GroupMember
from .models import Expense
from .serializers import ExpenseSerializer, ExpenseListSerializer


class AddExpenseView(generics.CreateAPIView):
    """POST /api/expenses/  – log a new expense inside a group."""
    serializer_class = ExpenseSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        expense = serializer.save()
        
        # Log to group activity feed
        from groups.utils import log_activity
        log_activity(
            group=expense.group,
            user=self.request.user,
            activity_type="expense_added",
            message=f"{self.request.user.name} paid ₹{expense.amount} for '{expense.title}'",
            expense=expense,
        )
        
        # Broadcast real-time notifications to all other group members
        from notifications.utils import notify_user
        other_members = GroupMember.objects.filter(
            group=expense.group
        ).exclude(user=self.request.user)
        
        for member in other_members:
            notify_user(
                user_id=member.user.id,
                message=f"{self.request.user.name} added a new expense '{expense.title}' of ₹{expense.amount} to '{expense.group.name}'.",
                group=expense.group,
            )


class ListGroupExpensesView(generics.ListAPIView):
    """GET /api/expenses/group/<group_id>/  – activity feed for a group."""
    serializer_class = ExpenseListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        group_id = self.kwargs["group_id"]
        # Verify requester is a member
        if not GroupMember.objects.filter(group_id=group_id, user=self.request.user).exists():
            raise PermissionDenied("You are not a member of this group.")
        return (
            Expense.objects.filter(group_id=group_id)
            .select_related("paid_by")
            .annotate(comment_count=Count("comments"))
            .order_by("-created_at")
        )


class ExpenseDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET / PATCH / DELETE /api/expenses/<pk>/"""
    serializer_class = ExpenseSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Expense.objects.filter(
            group__members__user=self.request.user
        ).select_related("paid_by", "group").distinct()

    def update(self, request, *args, **kwargs):
        expense = self.get_object()
        if expense.paid_by != request.user:
            return Response(
                {"detail": "Only the payer can modify this expense."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        expense = self.get_object()
        if expense.paid_by != request.user:
            return Response(
                {"detail": "Only the payer can delete this expense."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)