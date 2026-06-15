"""
Min-Cash-Flow settlement engine.

Given a list of expenses inside a group, it computes the minimum set of
transactions needed to settle all debts among members.

Algorithm
---------
1. Compute each member's *net balance*:
       net[u] = total paid by u  −  fair share of u
   where fair_share = total_group_spend / num_members

2. Separate members into *creditors* (net > 0) and *debtors* (net < 0).

3. Greedily match the largest creditor with the largest debtor,
   record the settlement, reduce both balances, repeat.

This is O(n log n) and produces at most (n-1) transactions.
"""
from __future__ import annotations

import heapq
from decimal import Decimal
from collections import defaultdict
from typing import List, Dict, Any


def compute_settlements(expenses: list) -> List[Dict[str, Any]]:
    """
    Parameters
    ----------
    expenses : list of dicts
        Each dict must have ``paid_by_id``, ``paid_by_name``, and ``amount``
        (a Decimal or float).

    Returns
    -------
    List of settlement dicts:
        {
            "from_user_id": str,
            "from_user_name": str,
            "to_user_id": str,
            "to_user_name": str,
            "amount": str,   # rounded to 2dp
        }
    """
    if not expenses:
        return []

    # Collect all unique users from expenses
    user_names: Dict[str, str] = {}
    for exp in expenses:
        user_names[str(exp["paid_by_id"])] = exp["paid_by_name"]

    num_members = len(user_names)
    if num_members <= 1:
        return []

    total = sum(Decimal(str(exp["amount"])) for exp in expenses)
    fair_share = total / num_members

    # Net balances: positive → owed money, negative → owes money
    net: Dict[str, Decimal] = defaultdict(Decimal)
    for uid in user_names:
        net[uid] = -fair_share  # everyone owes their fair share

    for exp in expenses:
        net[str(exp["paid_by_id"])] += Decimal(str(exp["amount"]))

    # Max-heaps (Python only has min-heap, so negate values)
    creditors: list = []  # (-balance, uid)
    debtors: list = []    # (-abs_balance, uid)

    for uid, balance in net.items():
        if balance > Decimal("0.005"):
            heapq.heappush(creditors, (-balance, uid))
        elif balance < Decimal("-0.005"):
            heapq.heappush(debtors, (balance, uid))  # balance is already negative

    settlements = []

    while creditors and debtors:
        cred_bal, cred_id = heapq.heappop(creditors)
        cred_bal = -cred_bal  # restore positive value

        debt_bal, debt_id = heapq.heappop(debtors)
        # debt_bal is negative

        settled = min(cred_bal, -debt_bal)
        settled = settled.quantize(Decimal("0.01"))

        settlements.append(
            {
                "from_user_id": debt_id,
                "from_user_name": user_names.get(debt_id, debt_id),
                "to_user_id": cred_id,
                "to_user_name": user_names.get(cred_id, cred_id),
                "amount": str(settled),
            }
        )

        cred_bal -= settled
        debt_bal += settled  # debt_bal is negative, so this reduces the debt

        if cred_bal > Decimal("0.005"):
            heapq.heappush(creditors, (-cred_bal, cred_id))
        if debt_bal < Decimal("-0.005"):
            heapq.heappush(debtors, (debt_bal, debt_id))

    return settlements