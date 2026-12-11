import json
import os
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from sqlmodel import Session, select

from common.db import create_db, engine

from common.models import Alert, AuthToken, FileCursor, Log


POLL_SECONDS = 2

SOURCES = {
    "archives": Path(os.environ.get("ARCHIVES_FILE", "/wazuh-logs/archives/archives.json")),
    "alerts":   Path(os.environ.get("ALERTS_FILE",   "/wazuh-logs/alerts/alerts.json")),
}



def extract_fields(rec: dict) -> dict:
    data = rec.get("data") or {}
    win  = (data.get("win") or {}).get("eventdata") or {}
    dec  = (rec.get("decoder") or {}).get("name")
    return {
        "src_ip":     data.get("srcip")   or data.get("src_ip")  or win.get("ipAddress"),
        "dst_ip":     data.get("dstip")   or data.get("dest_ip") or data.get("dst_ip"),
        "username":   data.get("srcuser") or data.get("dstuser") or data.get("user")
                       or win.get("targetUserName"),
        "event_type": data.get("event_type") or dec,
        "source": dec or ((rec.get("rule") or {}).get("groups") or [None])[0],
    }

def strip_nul(value):

    if isinstance(value, str):
        return value.replace("\x00", "�")
    if isinstance(value, dict):
        return {strip_nul(k): strip_nul(v) for k, v in value.items()}
    if isinstance(value, list):
        return [strip_nul(v) for v in value]
    return value


def parse_time(value):
    try:
        return datetime.fromisoformat(value) 
    except (TypeError, ValueError):
        return None


def token_from(rec: dict):
    return ((rec.get("agent") or {}).get("labels") or {}).get("auth_token")


def strip_token(rec: dict) -> None:
    labels = (rec.get("agent") or {}).get("labels")
    if isinstance(labels, dict):
        labels.pop("auth_token", None)



def store_archive(session, rec, token_id) -> int:
    rid = rec.get("id")
    wid = str(rid) if rid is not None else None
    if wid is not None and session.exec(select(Log.id).where(Log.wazuh_log_id == wid)).first() is not None:
        return 0

    f = extract_fields(rec)
    session.add(Log(
        wazuh_log_id=wid,
        token_id=token_id,
        agent_id=rec["agent"]["id"],
        event_time=parse_time(rec.get("timestamp")),
        decoder=(rec.get("decoder") or {}).get("name"),
        location=rec.get("location"),
        full_log=rec.get("full_log"),
        source=f["source"], event_type=f["event_type"],
        src_ip=f["src_ip"], dst_ip=f["dst_ip"], username=f["username"],
        event=rec,
    ))
    return 1


def store_alert(session, rec, token_id) -> int:
    rid = rec.get("id")
    wid = str(rid) if rid is not None else None
    if wid is not None and session.exec(select(Alert.id).where(Alert.wazuh_alert_id == wid)).first() is not None:
        return 0

    rule = rec.get("rule") or {}
    level = rule.get("level")
    groups = rule.get("groups")
    f = extract_fields(rec)
    session.add(Alert(
        wazuh_alert_id=wid,
        token_id=token_id,
        agent_id=rec["agent"]["id"],
        rule_id=str(rule["id"]) if rule.get("id") is not None else None,
        rule_level=int(level) if str(level).isdigit() else None,
        rule_description=rule.get("description"),
        rule_groups=[str(g) for g in groups] if isinstance(groups, list) else None,
        event_time=parse_time(rec.get("timestamp")),
        full_log=rec.get("full_log"),
        src_ip=f["src_ip"], event_type=f["event_type"],
        alert=rec,
    ))
    return 1

HANDLERS = {"archives": store_archive, "alerts": store_alert}


def set_cursor(session, name, inode, offset):
    cur = session.get(FileCursor, name)
    if cur is None:
        cur = FileCursor(name=name, file_inode=inode, file_offset=offset)
    else:
        cur.file_inode, cur.file_offset = inode, offset
    cur.updated_at = datetime.now(timezone.utc)
    session.add(cur)


def token_id_for(session, cache, token_value):

    if token_value in cache:
        return cache[token_value]
    tok = session.exec(select(AuthToken).where(AuthToken.token == token_value)).first()
    if tok is None:
        return None
    cache[token_value] = tok.id
    return tok.id



def process(name, token_cache):
    path = SOURCES[name]
    handler = HANDLERS[name]
    if not path.exists():
        return 0, 0

    stat = path.stat()
    inode, size = stat.st_ino, stat.st_size

    with Session(engine) as session:
        saved = session.get(FileCursor, name)

        if saved is None:

            set_cursor(session, name, inode, size)
            session.commit()
            print(f"[{name}] cursor initialized; waiting for new records.", flush=True)
            return 0, 0

        offset = saved.file_offset
        if saved.file_inode != inode or offset > size:
            print(f"[{name}] file rotated; reading new file from the start.", flush=True)
            offset = 0

        stored, skipped = 0, 0
        with path.open("rb") as source:
            source.seek(offset)
            while True:
                line = source.readline()
                if not line or not line.endswith(b"\n"):
                    break  

                try:
                    rec = strip_nul(json.loads(line))
                    if not isinstance(rec, dict):
                        raise ValueError("not a JSON object")
                except (ValueError, UnicodeDecodeError) as exc:
                    print(f"[{name}] skipping malformed line at byte {offset}: {exc}", flush=True)
                else:
                    token = token_from(rec)
                    token_id = token_id_for(session, token_cache, token) if token else None
                    if token_id is None:
                        skipped += 1          
                    else:
                        sp = session.begin_nested()
                        try:
                            stored += handler(session, rec, token_id)
                            sp.commit()
                        except Exception as exc:
                            sp.rollback()
                            print(f"[{name}] record rejected at byte {offset}: {exc}", flush=True)

                offset = source.tell()

            set_cursor(session, name, inode, offset)
            session.commit()

    return stored, skipped


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in SOURCES:
        sys.exit("usage: wazuh_midlware.py archives|alerts")
    create_db()
    name = sys.argv[1]
    token_cache = {}

    while True:
        try:
            stored, skipped = process(name, token_cache)
            if stored or skipped:
                print(f"[{name}] stored {stored}, skipped {skipped}", flush=True)
        except Exception as exc:
            print(f"[{name}] error: {exc}", flush=True)

        time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    main()
    