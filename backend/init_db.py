print("STEP 1: Starting database initialization", flush=True)

from backend.database.database import initialize_database

print("STEP 2: Database module imported", flush=True)

if __name__ == "__main__":
    print("STEP 3: Calling initialize_database()", flush=True)

    initialize_database()

    print("STEP 4: Database initialized successfully", flush=True)
    print("DATABASE TABLES CREATED SUCCESSFULLY!", flush=True)