from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from decimal import Decimal

from users.models import User
from groups.models import Group, GroupMember
from expenses.models import Expense
from comments.models import Comment
from notifications.models import Notification


class CommentTests(APITestCase):
    def setUp(self):
        self.alice = User.objects.create_user(
            name="Alice", email="alice@test.com", password="pass1234"
        )
        self.bob = User.objects.create_user(
            name="Bob", email="bob@test.com", password="pass1234"
        )
        self.group = Group.objects.create(name="Trip", created_by=self.alice)
        GroupMember.objects.create(group=self.group, user=self.alice, role=GroupMember.ROLE_ADMIN)
        GroupMember.objects.create(group=self.group, user=self.bob, role=GroupMember.ROLE_MEMBER)
        
        self.expense = Expense.objects.create(
            group=self.group, paid_by=self.alice, title="Hotel", amount=Decimal("200")
        )
        
        self.client.force_authenticate(user=self.alice)

    def test_add_comment_success(self):
        url = reverse("add-comment")
        res = self.client.post(url, {"expense_id": self.expense.id, "content": "Nice expense!"})
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Comment.objects.filter(expense=self.expense).count(), 1)

    def test_add_comment_notifies_other_members(self):
        # Alice comments, Bob should get a notification
        url = reverse("add-comment")
        self.client.post(url, {"expense_id": self.expense.id, "content": "Bob, look at this."})
        
        # Verify notification for Bob
        bob_notifications = Notification.objects.filter(user=self.bob)
        self.assertEqual(bob_notifications.count(), 1)
        self.assertIn("commented on 'Hotel'", bob_notifications.first().message)

    def test_list_comments(self):
        Comment.objects.create(expense=self.expense, user=self.alice, content="Comment 1")
        Comment.objects.create(expense=self.expense, user=self.bob, content="Comment 2")
        
        url = reverse("list-comments")
        res = self.client.get(f"{url}?expense={self.expense.id}")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        results = res.data.get("results", res.data)
        self.assertEqual(len(results), 2)
