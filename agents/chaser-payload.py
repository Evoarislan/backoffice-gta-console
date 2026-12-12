#!/usr/bin/env python3
"""Chaser agent payload. Runs inside a Sandcovery sandbox in live mode,
or locally in mock mode. Input: JSON on stdin, seeded overdue invoices.
Output: JSON on stdout, chase drafts plus run evidence. Drafts only.
Nothing is sent from here; the approval queue is the hard gate."""

import json
import socket
import sys
from datetime import datetime, timezone

data = json.load(sys.stdin)
run_started = datetime.now(timezone.utc).isoformat()


def rung_for(days_overdue, sent_rungs):
    due = 3 if days_overdue >= 45 else 2 if days_overdue >= 21 else 1 if days_overdue >= 7 else 0
    return due if due > max([0] + list(sent_rungs or [])) else 0


def money(n):
    return f"${n:,}"


def draft(inv, rung):
    amt = money(inv["amount"])
    if rung == 1:
        return {
            "subject": f"Friendly reminder: invoice {inv['number']} for {amt}",
            "body": f"Hi {inv['contact']}, a quick note that invoice {inv['number']} for {amt} was due {inv['daysOverdue']} days ago. If payment is already on its way, thank you and please ignore this. If not, e-transfer works well. Any questions, just reply. Dan, NorthPeak Heating and Air",
        }
    if rung == 2:
        return {
            "subject": f"Second notice: invoice {inv['number']} is {inv['daysOverdue']} days overdue",
            "body": f"Hi {inv['contact']}, invoice {inv['number']} for {amt} is now {inv['daysOverdue']} days past due. Please arrange payment this week, or reply with a date we can count on. Dan, NorthPeak Heating and Air",
        }
    return {
        "subject": f"Escalation: invoice {inv['number']}, {amt}, {inv['daysOverdue']} days overdue",
        "body": f"Hi {inv['contact']}, invoice {inv['number']} for {amt} is {inv['daysOverdue']} days overdue despite earlier reminders. We need payment or a written payment plan within five business days, after which the account goes to collections review and further work is paused. Dan, NorthPeak Heating and Air",
    }


drafts = []
for inv in data["invoices"]:
    rung = rung_for(inv["daysOverdue"], inv.get("sentRungs"))
    if not rung:
        continue
    drafts.append({
        "invoice": inv["number"],
        "customer": inv["customer"],
        "amount": inv["amount"],
        "daysOverdue": inv["daysOverdue"],
        "rung": rung,
        "status": "drafted",
        "createdBy": "chaser-agent",
        **draft(inv, rung),
    })

print(json.dumps({
    "agent": "chaser",
    "runStartedAt": run_started,
    "runFinishedAt": datetime.now(timezone.utc).isoformat(),
    "host": socket.gethostname(),
    "invoicesChecked": len(data["invoices"]),
    "overdueTotal": sum(i["amount"] for i in data["invoices"]),
    "drafts": drafts,
}, indent=2))
