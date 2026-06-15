from rest_framework.permissions import BasePermission
from .models import GroupMember


class IsGroupMember(BasePermission):
    """Allow access only to members of the target group.

    Expects the view to set ``self.kwargs['group_id']`` or ``self.kwargs['pk']``.
    """
    message = "You are not a member of this group."

    def has_permission(self, request, view):
        group_id = view.kwargs.get("group_id") or view.kwargs.get("pk")
        if not group_id:
            return False
        return GroupMember.objects.filter(
            group_id=group_id, user=request.user
        ).exists()


class IsGroupAdmin(BasePermission):
    """Allow access only to admins of the target group."""
    message = "Only group admins can perform this action."

    def has_permission(self, request, view):
        group_id = view.kwargs.get("group_id") or view.kwargs.get("pk")
        if not group_id:
            return False
        return GroupMember.objects.filter(
            group_id=group_id, user=request.user, role=GroupMember.ROLE_ADMIN
        ).exists()