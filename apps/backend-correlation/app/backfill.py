"""One-time backfill of promoted columns on existing rows."""
from sqlmodel import Session, select
from common.db import engine
from common.models import Alert, Log
from wazuh_midlware import extract_fields

def run(model, blob_attr, batch=2000):
    last = 0
    with Session(engine) as s:
        while True:
            rows = s.exec(select(model).where(model.id > last)
                          .order_by(model.id).limit(batch)).all()
            if not rows:
                break
            for r in rows:
                f = extract_fields(getattr(r, blob_attr))
                r.src_ip = f["src_ip"]
                r.event_type = f["event_type"]
                if model is Log:
                    r.source, r.dst_ip, r.username = f["source"], f["dst_ip"], f["username"]
            s.commit()
            last = rows[-1].id
            print(f"{model.__tablename__}: up to {last}", flush=True)

if __name__ == "__main__":
    run(Log, "event")
    run(Alert, "alert")
    print("done")