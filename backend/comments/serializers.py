from rest_framework import serializers
from users.serializers import UserProfileSerializer
from .models import Comment


class CommentSerializer(serializers.ModelSerializer):
    user = UserProfileSerializer(read_only=True)
    expense_id = serializers.UUIDField(write_only=True)

    class Meta:
        model = Comment
        fields = ["id", "expense_id", "user", "content", "created_at"]
        read_only_fields = ["id", "user", "created_at"]

    def validate(self, data):
        from expenses.models import Expense
        from groups.models import GroupMember
        request = self.context["request"]
        try:
            expense = Expense.objects.select_related("group").get(pk=data["expense_id"])
        except Expense.DoesNotExist:
            raise serializers.ValidationError({"expense_id": "Expense not found."})

        if not GroupMember.objects.filter(group=expense.group, user=request.user).exists():
            raise serializers.ValidationError("You are not a member of this group.")
        return data

    def create(self, validated_data):
        expense_id = validated_data.pop("expense_id")
        return Comment.objects.create(
            expense_id=expense_id,
            user=self.context["request"].user,
            **validated_data,
        )