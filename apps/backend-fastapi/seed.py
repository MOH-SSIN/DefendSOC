import os
import random
from datetime import datetime, timedelta, timezone

from sqlmodel import Session, SQLModel, create_engine, text
from common.models import AuthToken, Alert, Log

DATABASE_URL = os.environ["DATABASE_URL"]
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

engine = create_engine(DATABASE_URL)

AGENTS = ["agent-001", "agent-002", "agent-003"]
STATUSES = ["new", "investigating", "resolved", "false_positive"]
STATUS_WEIGHTS = [0.24, 0.28, 0.38, 0.10]

ALERT_RULES = [
    {
        "rule_id": "100100",
        "rule_groups": ["defendsoc_ssh_bruteforce", "authentication"],
        "rule_description": "Multiple SSH login failures from same source",
        "rule_level": 10,
    },
    {
        "rule_id": "100101",
        "rule_groups": ["defendsoc_ssh_bruteforce", "authentication"],
        "rule_description": "SSH brute force attack detected",
        "rule_level": 12,
    },
    {
        "rule_id": "100200",
        "rule_groups": ["defendsoc_sql_injection", "web"],
        "rule_description": "SQL injection attempt in query parameter",
        "rule_level": 14,
    },
    {
        "rule_id": "100201",
        "rule_groups": ["defendsoc_sql_injection", "web"],
        "rule_description": "UNION-based SQL injection detected",
        "rule_level": 15,
    },
    {
        "rule_id": "100300",
        "rule_groups": ["defendsoc_malware", "endpoint"],
        "rule_description": "Known malware signature detected on endpoint",
        "rule_level": 13,
    },
    {
        "rule_id": "100400",
        "rule_groups": ["defendsoc_privilege_escalation", "system"],
        "rule_description": "Unauthorized privilege escalation attempt",
        "rule_level": 14,
    },
    {
        "rule_id": "100500",
        "rule_groups": ["defendsoc_port_scan", "network"],
        "rule_description": "Sequential port scan detected from external IP",
        "rule_level": 8,
    },
    {
        "rule_id": "100501",
        "rule_groups": ["defendsoc_port_scan", "network"],
        "rule_description": "SYN scan detected on multiple ports",
        "rule_level": 9,
    },
    {
        "rule_id": "100502",
        "rule_groups": ["defendsoc_port_scan", "network"],
        "rule_description": "Aggressive Nmap scan from external host",
        "rule_level": 10,
    },
    {
        "rule_id": "100600",
        "rule_groups": ["defendsoc_suspicious_login", "authentication"],
        "rule_description": "Login from unusual geolocation",
        "rule_level": 7,
    },
    {
        "rule_id": "100601",
        "rule_groups": ["defendsoc_suspicious_login", "authentication"],
        "rule_description": "Login outside normal business hours",
        "rule_level": 6,
    },
    # "Other" alerts (no CUSTOM_TAGS match)
    {
        "rule_id": "200100",
        "rule_groups": ["firewall", "network"],
        "rule_description": "Firewall rule violation detected",
        "rule_level": 5,
    },
    {
        "rule_id": "200200",
        "rule_groups": ["dns", "network"],
        "rule_description": "Suspicious DNS query to known C2 domain",
        "rule_level": 11,
    },
    {
        "rule_id": "200300",
        "rule_groups": ["file_integrity", "system"],
        "rule_description": "Critical system file modified unexpectedly",
        "rule_level": 12,
    },
    {
        "rule_id": "200400",
        "rule_groups": ["web", "application"],
        "rule_description": "Directory traversal attempt on web server",
        "rule_level": 9,
    },
]

# weight distribution: more port scans and SSH, fewer malware
RULE_WEIGHTS = [12, 8, 10, 6, 5, 7, 20, 15, 10, 8, 6, 9, 7, 5, 6]

SRC_IPS = [
    "192.168.1.105", "10.0.0.23", "172.16.4.88", "10.10.5.12",
    "203.0.113.42", "198.51.100.17", "45.33.32.156", "91.189.94.40",
    "185.220.101.1", "23.129.64.100", "104.244.76.13", "77.247.181.162",
]

DST_IPS = ["10.0.0.1", "10.0.0.2", "10.0.0.3", "192.168.1.1", "172.16.0.10"]
USERNAMES = ["root", "admin", "ubuntu", "deploy", "www-data", "postgres", None]
SOURCES = ["sshd", "apache2", "nginx", "ossec", "kernel", "suricata", "auditd"]
EVENT_TYPES = ["authentication", "web-access", "network", "system", "firewall"]

DEV_TOKEN_HASH = "dev-token-hash-for-testing"
TOTAL_ALERTS = 350
TOTAL_LOGS = 500


def random_time(days_back=30):
    now = datetime.now(timezone.utc)
    offset = random.uniform(0, days_back * 86400)
    return now - timedelta(seconds=offset)


def make_alert_json(rule, src_ip, agent_id):
    return {
        "rule": {
            "id": rule["rule_id"],
            "level": rule["rule_level"],
            "description": rule["rule_description"],
            "groups": rule["rule_groups"],
        },
        "agent": {"id": agent_id},
        "data": {"srcip": src_ip},
    }


def make_log_json(source, event_type, src_ip):
    return {
        "source": source,
        "event_type": event_type,
        "data": {"srcip": src_ip},
    }


def seed():
    SQLModel.metadata.create_all(engine)

    with Session(engine) as session:
        existing = session.exec(
            text(f"SELECT id FROM auth_tokens WHERE token_hash = '{DEV_TOKEN_HASH}'")
        ).first()
        if existing:
            print(f"Token already exists (id={existing[0]}). Clearing old seed data...")
            session.exec(text(f"DELETE FROM alerts WHERE token_id = {existing[0]}"))
            session.exec(text(f"DELETE FROM logs WHERE token_id = {existing[0]}"))
            session.exec(text(f"DELETE FROM auth_tokens WHERE id = {existing[0]}"))
            session.commit()

        token = AuthToken(token_hash=DEV_TOKEN_HASH)
        session.add(token)
        session.commit()
        session.refresh(token)
        token_id = token.id
        print(f"Created auth token (id={token_id}, hash={DEV_TOKEN_HASH})")

        alerts = []
        for i in range(TOTAL_ALERTS):
            rule = random.choices(ALERT_RULES, weights=RULE_WEIGHTS, k=1)[0]
            status = random.choices(STATUSES, weights=STATUS_WEIGHTS, k=1)[0]
            src_ip = random.choice(SRC_IPS)
            agent_id = random.choice(AGENTS)
            event_time = random_time()

            alert = Alert(
                wazuh_alert_id=f"seed-alert-{i:05d}",
                token_id=token_id,
                agent_id=agent_id,
                rule_id=rule["rule_id"],
                rule_level=rule["rule_level"],
                rule_description=rule["rule_description"],
                rule_groups=rule["rule_groups"],
                event_time=event_time,
                full_log=f"[{event_time.isoformat()}] {rule['rule_description']} from {src_ip}",
                src_ip=src_ip,
                event_type=rule["rule_groups"][1] if len(rule["rule_groups"]) > 1 else "other",
                status=status,
                alert=make_alert_json(rule, src_ip, agent_id),
            )
            alerts.append(alert)

        session.add_all(alerts)
        print(f"Inserted {len(alerts)} alerts")

        logs = []
        for i in range(TOTAL_LOGS):
            source = random.choice(SOURCES)
            event_type = random.choice(EVENT_TYPES)
            src_ip = random.choice(SRC_IPS)
            agent_id = random.choice(AGENTS)
            event_time = random_time()

            log = Log(
                token_id=token_id,
                agent_id=agent_id,
                event_time=event_time,
                decoder=f"decoder-{source}",
                location=f"/var/log/{source}.log",
                full_log=f"[{event_time.isoformat()}] Sample log entry from {source}",
                source=source,
                event_type=event_type,
                src_ip=src_ip,
                dst_ip=random.choice(DST_IPS),
                username=random.choice(USERNAMES),
                event=make_log_json(source, event_type, src_ip),
            )
            logs.append(log)

        session.add_all(logs)
        print(f"Inserted {len(logs)} logs")

        session.commit()

    print(f"\nDone. Token hash for testing: {DEV_TOKEN_HASH}")
    print(f"Use this as the auth_token value returned by NestJS validation.")


if __name__ == "__main__":
    seed()