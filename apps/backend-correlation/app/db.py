import os

from sqlmodel import SQLModel, create_engine

DATABASE_URL = os.environ["DATABASE_URL"]
engine = create_engine(DATABASE_URL)


def create_db():
    # Import models so SQLModel registers their table metadata.
    import models  # noqa: F401

    SQLModel.metadata.create_all(engine)
