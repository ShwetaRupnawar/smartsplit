from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.contrib.auth import get_user_model
from .models import Notification
from .serializers import NotificationSerializer

User = get_user_model()

def notify_user(user_id, message, group=None):
    """
    Creates a Notification database entry and broadcasts it to the user's
    active WebSocket session (via Channels group name "user_<user_id>").
    """
    try:
        user = User.objects.get(pk=user_id)
    except User.DoesNotExist:
        return None

    # Save to DB
    notification = Notification.objects.create(
        user=user,
        message=message,
        group=group
    )

    # Serialize data
    serializer = NotificationSerializer(notification)
    data = serializer.data

    # Send to WebSocket if Channels is active
    channel_layer = get_channel_layer()
    if channel_layer:
        async_to_sync(channel_layer.group_send)(
            f"user_{user_id}",
            {
                "type": "send_notification",
                "message": data
            }
        )

    return notification
