from django.urls import path
from .views import (
    GenerateSettlementView,
    ListGroupSettlementsView,
    SettlementHistoryView,
    MarkPaidView,
)

urlpatterns = [
    # Run the algorithm and get the optimised plan
    path("generate/<uuid:group_id>/", GenerateSettlementView.as_view(), name="generate-settlement"),

    # List current settlement rows for a group (?status=pending|paid)
    path("group/<uuid:group_id>/", ListGroupSettlementsView.as_view(), name="list-group-settlements"),

    # Historical snapshot log
    path("history/<uuid:group_id>/", SettlementHistoryView.as_view(), name="settlement-history"),

    # Mark a single transaction paid
    path("<uuid:pk>/mark-paid/", MarkPaidView.as_view(), name="mark-settlement-paid"),
]