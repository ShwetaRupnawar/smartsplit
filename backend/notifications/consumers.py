import json
from urllib.parse import parse_qs
from channels.generic.websocket import AsyncWebsocketConsumer
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import AccessToken
from channels.db import database_sync_to_async

User = get_user_model()

class NotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        # Default user from scope (if authenticated via session)
        self.user = self.scope.get("user")
        
        # If not authenticated, try token from query params
        if not self.user or self.user.is_anonymous:
            query_string = self.scope.get("query_string", b"").decode("utf-8")
            query_params = parse_qs(query_string)
            token = query_params.get("token", [None])[0]
            if token:
                try:
                    self.user = await self.get_user_from_token(token)
                except Exception:
                    self.user = None

        if self.user and not self.user.is_anonymous:
            self.group_name = f"user_{self.user.id}"
            # Join channel group
            await self.channel_layer.group_add(
                self.group_name,
                self.channel_name
            )
            await self.accept()
        else:
            # Reject connection if not authenticated
            await self.close()

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )

    @database_sync_to_async
    def get_user_from_token(self, token_string):
        try:
            access_token = AccessToken(token_string)
            user_id = access_token["user_id"]
            return User.objects.get(id=user_id)
        except Exception:
            return None

    # Receive message from channel group
    async def send_notification(self, event):
        message = event["message"]
        # Send message to WebSocket
        await self.send(text_data=json.dumps(message))
