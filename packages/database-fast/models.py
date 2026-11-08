"""SQLModel models for DB2 — the single source of truth for the schema.

Written in SQLModel style: plain `Field(...)` for every column (sa_type for the
Postgres-specific types, sa_column_kwargs for server defaults). Only table-level
things that SQLModel has no shortcut for — CHECK constraints and composite
indexes — use __table_args__.

All tables, indexes, constraints and defaults live here. There is no schema.sql:
call create_db() (see db.py) to create the tables.
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import BigInteger, CheckConstraint, DateTime, Index, SmallInteger, Text, func
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlmodel import Field, SQLModel

# reusable bits
_PK = dict(default=None, primary_key=True, sa_type=BigInteger)
_NOW = dict(sa_type=DateTime(timezone=True),
            sa_column_kwargs={"server_default": func.now(), "nullable": False})
_TS = dict(default=None, sa_type=DateTime(timezone=True))


class AuthToken(SQLModel, table=True):
    __tablename__ = "auth_tokens"
    __table_args__ = (
        CheckConstraint("(bound_agent_id IS NULL) = (bound_at IS NULL)",
                        name="auth_tokens_bound_chk"),
    )

    id: Optional[int] = Field(**_PK)
    token_hash: str = Field(unique=True, sa_type=Text)
    bound_agent_id: Optional[str] = Field(default=None, sa_type=Text)
    bound_at: Optional[datetime] = Field(**_TS)
    created_at: Optional[datetime] = Field(default=None, **_NOW)


class Log(SQLModel, table=True):
    __tablename__ = "logs"
    __table_args__ = (
        Index("logs_token_time_idx", "token_id", "event_time"),
        Index("logs_agent_idx", "agent_id"),
    )

    id: Optional[int] = Field(**_PK)
    token_id: int = Field(foreign_key="auth_tokens.id", ondelete="CASCADE", sa_type=BigInteger)
    agent_id: str = Field(sa_type=Text)
    event_time: Optional[datetime] = Field(**_TS)
    decoder: Optional[str] = Field(default=None, sa_type=Text)
    location: Optional[str] = Field(default=None, sa_type=Text)
    full_log: Optional[str] = Field(default=None, sa_type=Text)
    event: dict = Field(sa_type=JSONB)
    received_at: Optional[datetime] = Field(default=None, **_NOW)


class Alert(SQLModel, table=True):
    __tablename__ = "alerts"
    __table_args__ = (
        CheckConstraint("rule_level BETWEEN 0 AND 15", name="alerts_rule_level_chk"),
        Index("alerts_token_time_idx", "token_id", "event_time"),
        Index("alerts_token_level_idx", "token_id", "rule_level"),
    )

    id: Optional[int] = Field(**_PK)
    wazuh_alert_id: str = Field(unique=True, sa_type=Text)
    token_id: int = Field(foreign_key="auth_tokens.id", ondelete="CASCADE", sa_type=BigInteger)
    agent_id: str = Field(sa_type=Text)
    rule_id: Optional[str] = Field(default=None, sa_type=Text)
    rule_level: Optional[int] = Field(default=None, sa_type=SmallInteger)
    rule_description: Optional[str] = Field(default=None, sa_type=Text)
    rule_groups: Optional[list] = Field(default=None, sa_type=ARRAY(Text))
    event_time: Optional[datetime] = Field(**_TS)
    full_log: Optional[str] = Field(default=None, sa_type=Text)
    alert: dict = Field(sa_type=JSONB)
    received_at: Optional[datetime] = Field(default=None, **_NOW)


class FileCursor(SQLModel, table=True):
    __tablename__ = "file_cursor"

    name: str = Field(primary_key=True, sa_type=Text)        # 'archives' or 'alerts'
    file_inode: int = Field(sa_type=BigInteger)
    file_offset: int = Field(sa_type=BigInteger)
    updated_at: Optional[datetime] = Field(default=None, **_NOW)