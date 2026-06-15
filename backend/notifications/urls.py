from django.urls import path
from .views import (
    ListNotificationsView,
    MarkNotificationReadView,
    MarkAllNotificationsReadView,
)

urlpatterns = [
    path("", ListNotificationsView.as_view(), name="list-notifications"),
    path("<uuid:pk>/read/", MarkNotificationReadView.as_view(), name="mark-notification-read"),
    path("read-all/", MarkAllNotificationsReadView.as_view(), name="mark-all-notifications-read"),
]
