"""
backend/app/db/init_db.py — Creates all tables on first startup
"""
import logging
from backend.app.db.session import engine
from backend.app.db.models import Base

logger = logging.getLogger("clinicalai.db")


def init_db() -> None:
    """Create all database tables if they don't exist."""
    logger.info("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables ready.")


if __name__ == "__main__":
    init_db()
