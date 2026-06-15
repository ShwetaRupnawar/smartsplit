from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Comment
from .serializers import CommentSerializer


class AddCommentView(generics.CreateAPIView):
    """POST /api/comments/  – add a comment to an expense."""
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        comment = serializer.save()
        expense = comment.expense

        # Log to group activity feed
        from groups.utils import log_activity
        log_activity(
            group=expense.group,
            user=self.request.user,
            activity_type="comment_added",
            message=f"{self.request.user.name} commented on '{expense.title}'",
            expense=expense,
        )
        
        # Broadcast real-time notifications to all other group members
        from notifications.utils import notify_user
        from groups.models import GroupMember
        
        other_members = GroupMember.objects.filter(
            group=expense.group
        ).exclude(user=self.request.user)
        
        for member in other_members:
            notify_user(
                user_id=member.user.id,
                message=f"{self.request.user.name} commented on '{expense.title}': \"{comment.content[:50]}\"",
                group=expense.group,
            )



class ListCommentsView(generics.ListAPIView):
    """GET /api/comments/?expense=<uuid>  – list comments for an expense."""
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        expense_id = self.request.query_params.get("expense")
        if not expense_id:
            return Comment.objects.none()
        return (
            Comment.objects.filter(expense_id=expense_id)
            .select_related("user")
            .order_by("created_at")
        )


class CommentDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET / PATCH / DELETE /api/comments/<pk>/"""
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Comment.objects.filter(user=self.request.user)

    def destroy(self, request, *args, **kwargs):
        comment = self.get_object()
        if comment.user != request.user:
            return Response(
                {"detail": "You can only delete your own comments."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)