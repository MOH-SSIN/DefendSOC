import os

# All from SQLModel -- it re-exports create_engine, Session and text from SQLAlchemy.
from sqlmodel import Session, SQLModel, create_engine, text

from . import models  # noqa: F401  (importing registers the tables on SQLModel.metadata)

DATABASE_URL = os.environ["DATABASE_URL"]

# Force the psycopg (v3) driver. Plain "postgresql://" makes SQLAlchemy reach
# for psycopg2, which isn't installed (we ship psycopg[binary] v3).
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

# pool_pre_ping quietly reconnects a pooled connection that went stale.
engine = create_engine(DATABASE_URL, pool_pre_ping=True)

_LOCK_ID = 7424201  # any constant; serializes concurrent create_db() calls


def get_session():
    """FastAPI dependency: yields a session, closes it after the request."""
    with Session(engine) as session:
        yield session


def create_db() -> None:
    """Create any missing tables/indexes (first-time setup, NOT a migration).

    Only the correlation (reader) service should call this. The advisory lock
    makes it safe even if both its readers boot at the same moment.

    NOTE: create_all only creates MISSING tables. It will not add new columns
    to a table that already exists -- run the ALTER TABLE migration for that.
    """
    with engine.connect() as conn:
        conn.execute(text("SELECT pg_advisory_lock(:k)"), {"k": _LOCK_ID})
        try:
            SQLModel.metadata.create_all(conn)
            conn.commit()
        finally:
            conn.execute(text("SELECT pg_advisory_unlock(:k)"), {"k": _LOCK_ID})