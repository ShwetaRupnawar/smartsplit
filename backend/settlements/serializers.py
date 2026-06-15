from rest_framework import serializers
from users.serializers import UserProfileSerializer
from .models import Settlement, SettlementSnapshot


class SettlementSerializer(serializers.ModelSerializer):
    from_user = UserProfileSerializer(read_only=True)
    to_user = UserProfileSerializer(read_only=True)

    class Meta:
        model = Settlement
        fields = [
            "id",
            "group",
            "from_user",
            "to_user",
            "amount",
            "currency",
            "status",
            "paid_at",
            "created_at",
        ]
        read_only_fields = [
            "id", "group", "from_user", "to_user",
            "amount", "currency", "created_at",
        ]


class MarkPaidSerializer(serializers.ModelSerializer):
    """Used for PATCH /api/settlements/<pk>/mark-paid/"""

    class Meta:
        model = Settlement
        fields = ["status", "paid_at"]

    def validate_status(self, value):
        if value != Settlement.STATUS_PAID:
            raise serializers.ValidationError(
                "Only 'paid' is a valid status transition via this endpoint."
            )
        return value


class SettlementSnapshotSerializer(serializers.ModelSerializer):
    generated_by = UserProfileSerializer(read_only=True)
    transactions = serializers.SerializerMethodField()

    class Meta:
        model = SettlementSnapshot
        fields = [
            "id",
            "group",
            "generated_by",
            "total_expenses",
            "num_transactions",
            "transactions",
            "created_at",
        ]
        read_only_fields = fields

    def get_transactions(self, obj):
        return obj.payload


class GenerateSettlementResponseSerializer(serializers.Serializer):
    """
    Shape returned by POST /api/settlements/generate/<group_id>/
    Not a model serializer – used only for documentation / response shaping.
    """
    snapshot_id = serializers.UUIDField()
    group_id = serializers.UUIDField()
    total_expenses = serializers.DecimalField(max_digits=14, decimal_places=2)
    num_transactions = serializers.IntegerField()
    transactions = serializers.ListField(child=serializers.DictField())