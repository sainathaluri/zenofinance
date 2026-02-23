"""
Migration: Change transaction_categories unique constraint from (name) to (name, company_id)
so the same category name can exist for different companies.
Run once on your MySQL database (e.g. on VPS).
"""
import os
import sys

# Ensure backend root is on path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from dotenv import load_dotenv
load_dotenv()

from sqlalchemy import text
from database import engine

def migrate():
    url = os.getenv("DATABASE_URL", "")
    if "mysql" not in url.lower():
        print("This migration is for MySQL. Skipping (or run manually for your DB).")
        return

    with engine.begin() as conn:
        # MySQL: drop the old unique index on `name` (name is often the index name)
        try:
            conn.execute(text("ALTER TABLE transaction_categories DROP INDEX name"))
            print("Dropped old unique index on 'name'")
        except Exception as e:
            if "1091" in str(e) or "check that it exists" in str(e).lower():
                print("No index 'name' found (may already be migrated)")
            else:
                try:
                    conn.execute(text("ALTER TABLE transaction_categories DROP INDEX ix_transaction_categories_name"))
                    print("Dropped old unique index ix_transaction_categories_name")
                except Exception:
                    raise e

        # Add composite unique constraint
        try:
            conn.execute(text(
                "ALTER TABLE transaction_categories ADD UNIQUE KEY uq_cat_name_company (name, company_id)"
            ))
            print("Added unique constraint (name, company_id)")
        except Exception as e:
            if "1061" in str(e) or "Duplicate" in str(e):
                print("Unique constraint uq_cat_name_company already exists")
            else:
                raise

    print("Migration completed successfully.")

if __name__ == "__main__":
    migrate()
