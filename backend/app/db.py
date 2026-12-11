from collections.abc import Iterator

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import BASE_DIR, get_settings

settings = get_settings()
(BASE_DIR / "data").mkdir(exist_ok=True)

connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
engine = create_engine(settings.database_url, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Columns added after a table was first created. create_all() only makes missing tables, so add these
# to existing databases by hand. (Table, column, SQL type and default.)
ADDED_COLUMNS = [
    ("profiles", "breathing_guide", "BOOLEAN", "TRUE"),
    ("profiles", "use_name", "BOOLEAN", "TRUE"),
]


def upgrade_schema() -> None:
    insp = inspect(engine)
    with engine.begin() as conn:
        for table, column, sqltype, default in ADDED_COLUMNS:
            if not insp.has_table(table):
                continue
            if column not in {c["name"] for c in insp.get_columns(table)}:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {sqltype} NOT NULL DEFAULT {default}"))
