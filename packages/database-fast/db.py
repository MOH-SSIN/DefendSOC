"""Database engine and table creation for DB2.

The SQLModel models (models.py) are the single source of truth for the schema.
create_db() creates any missing tables/indexes/constraints from them.
"""

import os

from sqlalchemy import text
from sqlmodel import SQLModel, create_engine

import models  # noqa: F401  (importing registers the models on SQLModel.metadata)

DATABASE_URL = os.environ["DATABASE_URL"]

# pool_pre_ping reconnects transparently if a pooled connection went stale.
engine = create_engine(DATABASE_URL, pool_pre_ping=True)

_LOCK_ID = 7424201   # arbitrary constant so only one process creates the schema at a time


def create_db() -> None:
    """Create any missing tables/indexes/constraints (first-time setup, not a migration).

    An advisory lock makes it safe for several processes (both readers, the API)
    to call this at the same time.
    """
    with engine.connect() as conn:
        conn.execute(text("SELECT pg_advisory_lock(:k)"), {"k": _LOCK_ID})
        try:
            SQLModel.metadata.create_all(conn)
            conn.commit()
        finally:
            conn.execute(text("SELECT pg_advisory_unlock(:k)"), {"k": _LOCK_ID})