from django.urls import path
from .views import AddExpenseView, ListGroupExpensesView, ExpenseDetailView

urlpatterns = [
    path("", AddExpenseView.as_view(), name="add-expense"),
    path("group/<uuid:group_id>/", ListGroupExpensesView.as_view(), name="list-group-expenses"),
    path("<uuid:pk>/", ExpenseDetailView.as_view(), name="expense-detail"),
]