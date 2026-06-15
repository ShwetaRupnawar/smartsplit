from django.urls import path
from .views import AddCommentView, ListCommentsView, CommentDetailView

urlpatterns = [
    path("", AddCommentView.as_view(), name="add-comment"),
    path("list/", ListCommentsView.as_view(), name="list-comments"),
    path("<uuid:pk>/", CommentDetailView.as_view(), name="comment-detail"),
]