from rest_framework import serializers
from users.serializers import UserProfileSerializer
from .models import Expense


class ExpenseSerializer(serializers.ModelSerializer):
    paid_by = UserProfileSerializer(read_only=True)
    group_id = serializers.UUIDField(write_only=True)

    class Meta:
        model = Expense
        fields = [
            "id", "group_id", "paid_by", "title", "description",
            "amount", "currency", "receipt_url", "category", "created_at",
        ]
        read_only_fields = ["id", "paid_by", "created_at"]

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Amount must be positive.")
        return value

    def validate(self, data):
        from groups.models import GroupMember
        request = self.context["request"]
        group_id = data.get("group_id")
        if not GroupMember.objects.filter(group_id=group_id, user=request.user).exists():
            raise serializers.ValidationError("You are not a member of this group.")
        return data

    def create(self, validated_data):
        group_id = validated_data.pop("group_id")
        return Expense.objects.create(
            group_id=group_id,
            paid_by=self.context["request"].user,
            **validated_data,
        )


class ExpenseListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for feed listings."""
    paid_by = UserProfileSerializer(read_only=True)
    comment_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Expense
        fields = ["id", "paid_by", "title", "amount", "currency", "category", "comment_count", "created_at"]