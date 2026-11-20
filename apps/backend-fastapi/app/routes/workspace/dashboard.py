from typing import Optional

from fastapi import APIRouter, Depends, Query

from sqlmodel import Session, func, select

from common.db import get_session
from common.models import Alert
#... insted of .. in line 10 and in line 11 ... and the name from the schemas to schema
from ...dependencies import require_workspace_access, token_id_for
from ...schema import WorkspaceCtx

router = APIRouter()

CUSTOM_TAGS = {
    "defendsoc_ssh_bruteforce": "SSH Brute Force",
    "defendsoc_sql_injection": "SQL Injection",
    "defendsoc_malware": "Malware Detected",
    "defendsoc_privilege_escalation": "Privilege Escalation",
    "defendsoc_port_scan": "Port Scan",
    "defendsoc_suspicious_login": "Suspicious Login",
}

ALERT_TYPES = [*CUSTOM_TAGS.values(), "Other"]


def get_alert_type(rule_groups: list[str] | None) -> str:
    """Return the pie-chart type of one alert."""
    for tag, type_name in CUSTOM_TAGS.items():
        if tag in (rule_groups or []):  # rule_groups can be NULL in the database
            return type_name
    return "Other"


def load_alert_groups(session: Session, token_id: int):
    return session.exec(
        select(Alert.rule_id, Alert.rule_groups, Alert.rule_description, func.count())
        .where(Alert.token_id == token_id)
        .group_by(Alert.rule_id, Alert.rule_groups, Alert.rule_description)
    ).all()

@router.get("/dashboard")
def get_dashboard_statistics(
    ctx: WorkspaceCtx = Depends(require_workspace_access),
    session: Session = Depends(get_session),
):
    tid = token_id_for(session, ctx.auth_token)
    status_rows = session.exec(
        select(Alert.status, func.count())
        .where(Alert.token_id == tid)
        .group_by(Alert.status)
    ).all()

    status_counts: dict[str, int] = {}
    for status, count in status_rows:
        key = status.lower()  # "Resolved" and "resolved" are the same status
        status_counts[key] = status_counts.get(key, 0) + count

    type_counts = {name: 0 for name in ALERT_TYPES}
    other_alerts = []

    for rule_id, rule_groups, description, count in load_alert_groups(session, tid):
        type_name = get_alert_type(rule_groups)
        type_counts[type_name] += count

        if type_name == "Other":
            other_alerts.append(
                {"rule_id": rule_id, "rule_description": description, "rule_groups": rule_groups, "count": count}
            )

    other_alerts.sort(key=lambda row: row["count"], reverse=True)

    return {
        "total_alerts": sum(status_counts.values()),
        "total_false_positive_alerts": status_counts.get("false_positive", 0),
        "total_investigating_alerts": status_counts.get("investigating", 0),
        "total_resolved_alerts": status_counts.get("resolved", 0),
        "alert_types": [{"name": n, "count": c} for n, c in type_counts.items()],
        "other_alerts": other_alerts[:20],  # top 20 alerts without a tag
    }