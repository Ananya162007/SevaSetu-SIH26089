import sqlite3

DB_PATH = "backend/database/sih_platform.db"

connection = sqlite3.connect(DB_PATH)

cursor = connection.cursor()

columns = [
    row[1]
    for row in cursor.execute(
        "PRAGMA table_info(worker_profiles)"
    ).fetchall()
]

if "max_service_distance" not in columns:

    cursor.execute("""
        ALTER TABLE worker_profiles
        ADD COLUMN max_service_distance INTEGER NOT NULL DEFAULT 15
    """)

    connection.commit()

    print("SUCCESS: Maximum service distance column added.")

else:

    print("INFO: Maximum service distance column already exists.")

connection.close()