from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated

from .models import Group, GroupMember
from .serializers import GroupSerializer, AddMemberSerializer
from .permissions import IsGroupMember


class CreateGroupView(generics.CreateAPIView):
    """POST /api/groups/  – create a new group; creator becomes admin."""
    serializer_class = GroupSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        group = serializer.save(created_by=self.request.user)
        GroupMember.objects.create(
            group=group, user=self.request.user, role=GroupMember.ROLE_ADMIN
        )


class ListGroupsView(generics.ListAPIView):
    """GET /api/groups/  – list groups the authenticated user belongs to."""
    serializer_class = GroupSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Group.objects.filter(
            members__user=self.request.user
        ).prefetch_related("members__user").select_related("created_by")


class GroupDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET / PATCH / DELETE /api/groups/<pk>/"""
    serializer_class = GroupSerializer
    permission_classes = [IsAuthenticated, IsGroupMember]

    def get_queryset(self):
        return Group.objects.prefetch_related("members__user").select_related("created_by")


class AddMemberView(APIView):
    """POST /api/groups/<group_id>/add-member/"""
    permission_classes = [IsAuthenticated, IsGroupMember]

    def post(self, request, group_id):
        serializer = AddMemberSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        invited_user = serializer.context["invited_user"]
        group = Group.objects.get(pk=group_id)

        _, created = GroupMember.objects.get_or_create(
            group=group, user=invited_user,
            defaults={"role": GroupMember.ROLE_MEMBER},
        )
        if not created:
            return Response(
                {"detail": "User is already a member of this group."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response({"detail": f"{invited_user.name} added to {group.name}."}, status=status.HTTP_201_CREATED)


class RemoveMemberView(APIView):
    """DELETE /api/groups/<group_id>/remove-member/<user_id>/"""
    permission_classes = [IsAuthenticated, IsGroupMember]

    def delete(self, request, group_id, user_id):
        deleted, _ = GroupMember.objects.filter(
            group_id=group_id, user_id=user_id
        ).delete()
        if not deleted:
            return Response({"detail": "Member not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)


from decimal import Decimal
from django.db.models import Sum
from expenses.models import Expense
from .serializers import ActivitySerializer
from .models import Activity

class GroupBalancesView(APIView):
    """
    GET /api/groups/<group_id>/balances/
    
    Dynamically computes total group spend, fair share per member,
    and the net balance (total paid - fair share) for each member.
    """
    permission_classes = [IsAuthenticated, IsGroupMember]

    def get(self, request, group_id):
        try:
            group = Group.objects.get(pk=group_id)
        except Group.DoesNotExist:
            return Response({"detail": "Group not found."}, status=status.HTTP_404_NOT_FOUND)

        members = GroupMember.objects.filter(group=group).select_related("user")
        num_members = members.count()

        if num_members == 0:
            return Response({
                "total_spend": "0.00",
                "per_user_spend": "0.00",
                "balances": []
            })

        total_spend = Expense.objects.filter(group=group).aggregate(total=Sum("amount"))["total"] or Decimal("0.00")
        per_user_spend = (total_spend / Decimal(num_members)).quantize(Decimal("0.01"))

        user_expenses = Expense.objects.filter(group=group).values("paid_by").annotate(total_paid=Sum("amount"))
        user_paid_map = {str(item["paid_by"]): item["total_paid"] for item in user_expenses}

        balances = []
        for member in members:
            user = member.user
            total_paid = user_paid_map.get(str(user.id), Decimal("0.00"))
            net_balance = total_paid - per_user_spend
            balances.append({
                "user": {
                    "id": str(user.id),
                    "name": user.name,
                    "email": user.email,
                    "avatar": user.avatar
                },
                "total_paid": str(total_paid.quantize(Decimal("0.01"))),
                "net_balance": str(net_balance.quantize(Decimal("0.01")))
            })

        return Response({
            "total_spend": str(total_spend.quantize(Decimal("0.01"))),
            "per_user_spend": str(per_user_spend),
            "balances": balances
        })


class GroupActivitiesView(generics.ListAPIView):
    """
    GET /api/groups/<group_id>/activities/
    
    Returns the unified activity feed for the group.
    """
    serializer_class = ActivitySerializer
    permission_classes = [IsAuthenticated, IsGroupMember]

    def get_queryset(self):
        group_id = self.kwargs["group_id"]
        return Activity.objects.filter(group_id=group_id).select_related("user").order_by("-created_at")