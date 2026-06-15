import uuid
from django.db import models
from django.conf import settings


class Expense(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    group = models.ForeignKey(
        "groups.Group", on_delete=models.CASCADE, related_name="expenses"
    )
    paid_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="expenses_paid",
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=3, default="INR")
    receipt_url = models.URLField(blank=True, null=True)
    CATEGORY_CHOICES = [
        ("food", "Food & Dining"),
        ("travel", "Travel & Transit"),
        ("lodging", "Lodging & Rent"),
        ("entertainment", "Entertainment"),
        ("shopping", "Shopping"),
        ("others", "Others"),
    ]
    category = models.CharField(
        max_length=50,
        choices=CATEGORY_CHOICES,
        default="others",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "expenses"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} – {self.amount} {self.currency}"