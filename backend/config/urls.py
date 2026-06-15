"""
SmartSplit - Root URL Configuration
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path("admin/", admin.site.urls),

    # Auth
    path("api/auth/", include("users.urls")),

    # Groups
    path("api/groups/", include("groups.urls")),

    # Expenses
    path("api/expenses/", include("expenses.urls")),

    # Comments
    path("api/comments/", include("comments.urls")),

    # Settlements
    path("api/settlements/", include("settlements.urls")),

    # Notifications
    path("api/notifications/", include("notifications.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)