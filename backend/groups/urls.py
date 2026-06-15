from django.urls import path
from .views import (
    CreateGroupView,
    ListGroupsView,
    GroupDetailView,
    AddMemberView,
    RemoveMemberView,
    GroupBalancesView,
    GroupActivitiesView,
)

urlpatterns = [
    path("", ListGroupsView.as_view(), name="list-groups"),
    path("create/", CreateGroupView.as_view(), name="create-group"),
    path("<uuid:pk>/", GroupDetailView.as_view(), name="group-detail"),
    path("<uuid:group_id>/add-member/", AddMemberView.as_view(), name="add-member"),
    path("<uuid:group_id>/remove-member/<uuid:user_id>/", RemoveMemberView.as_view(), name="remove-member"),
    path("<uuid:group_id>/balances/", GroupBalancesView.as_view(), name="group-balances"),
    path("<uuid:group_id>/activities/", GroupActivitiesView.as_view(), name="group-activities"),
]