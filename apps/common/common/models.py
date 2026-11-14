from datetime import datetime
from typing import Optional

# Everything comes from SQLModel (it re-exports these SQLAlchemy names)...
from sqlmodel import (
    ARRAY, BigInteger, CheckConstraint, DateTime, Field, Index,
    SmallInteger, SQLModel, Text, func,
)
# ...except JSONB: it's Postgres-specific and has no SQLModel equivalent.
from sqlalchemy.dialects.postgresql import JSONB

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
        # indexes for the dashboard filters / "top sources"
        Index("logs_token_source_idx", "token_id", "source"),
        Index("logs_token_type_idx", "token_id", "event_type"),
        Index("logs_token_srcip_idx", "token_id", "src_ip"),
    )

    id: Optional[int] = Field(**_PK)
    token_id: int = Field(foreign_key="auth_tokens.id", ondelete="CASCADE", sa_type=BigInteger)
    agent_id: str = Field(sa_type=Text)
    event_time: Optional[datetime] = Field(**_TS)
    decoder: Optional[str] = Field(default=None, sa_type=Text)
    location: Optional[str] = Field(default=None, sa_type=Text)
    full_log: Optional[str] = Field(default=None, sa_type=Text)
    # --- promoted fields: filtered / grouped on by the dashboard ---
    source: Optional[str] = Field(default=None, sa_type=Text)
    event_type: Optional[str] = Field(default=None, sa_type=Text)
    src_ip: Optional[str] = Field(default=None, sa_type=Text)
    dst_ip: Optional[str] = Field(default=None, sa_type=Text)
    username: Optional[str] = Field(default=None, sa_type=Text)
    event: dict = Field(sa_type=JSONB)
    received_at: Optional[datetime] = Field(default=None, **_NOW)


class Alert(SQLModel, table=True):
    __tablename__ = "alerts"
    __table_args__ = (
        CheckConstraint("rule_level BETWEEN 0 AND 15", name="alerts_rule_level_chk"),
        Index("alerts_token_time_idx", "token_id", "event_time"),
        Index("alerts_token_level_idx", "token_id", "rule_level"),
        # index for the Alerts status tabs
        Index("alerts_token_status_idx", "token_id", "status"),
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
    # --- promoted + workflow ---
    src_ip: Optional[str] = Field(default=None, sa_type=Text)       # the "group" shown on the card
    event_type: Optional[str] = Field(default=None, sa_type=Text)
    status: str = Field(default="new", sa_type=Text)                # new | acknowledged | investigating | resolved
    alert: dict = Field(sa_type=JSONB)
    received_at: Optional[datetime] = Field(default=None, **_NOW)


class FileCursor(SQLModel, table=True):
    __tablename__ = "file_cursor"

    name: str = Field(primary_key=True, sa_type=Text)        # 'archives' or 'alerts'
    file_inode: int = Field(sa_type=BigInteger)
    file_offset: int = Field(sa_type=BigInteger)
    updated_at: Optional[datetime] = Field(default=None, **_NOW)