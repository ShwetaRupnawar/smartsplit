from rest_framework import serializers
from .models import Notification

class NotificationSerializer(serializers.ModelSerializer):
    group_name = serializers.ReadOnlyField(source="group.name")

    class Meta:
        model = Notification
        fields = [
            "id",
            "group",
            "group_name",
            "message",
            "is_read",
            "created_at",
        ]
        read_only_fields = ["id", "group", "group_name", "message", "created_at"]
