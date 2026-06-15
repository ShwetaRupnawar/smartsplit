from rest_framework import serializers
from users.serializers import UserProfileSerializer
from .models import Group, GroupMember, Activity


class GroupMemberSerializer(serializers.ModelSerializer):
    user = UserProfileSerializer(read_only=True)

    class Meta:
        model = GroupMember
        fields = ["id", "user", "role", "joined_at"]


class GroupSerializer(serializers.ModelSerializer):
    members = GroupMemberSerializer(many=True, read_only=True)
    created_by = UserProfileSerializer(read_only=True)
    member_count = serializers.SerializerMethodField()

    class Meta:
        model = Group
        fields = ["id", "name", "description", "created_by", "members", "member_count", "created_at"]
        read_only_fields = ["id", "created_by", "created_at"]

    def get_member_count(self, obj):
        return obj.members.count()


class AddMemberSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        from users.models import User
        try:
            self.context["invited_user"] = User.objects.get(email=value)
        except User.DoesNotExist:
            raise serializers.ValidationError("No user with this email address.")
        return value


class ActivitySerializer(serializers.ModelSerializer):
    user = UserProfileSerializer(read_only=True)

    class Meta:
        model = Activity
        fields = ["id", "activity_type", "message", "expense", "user", "created_at"]
        read_only_fields = ["id", "created_at"]