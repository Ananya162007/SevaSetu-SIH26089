
import getpass

from backend.database.database import SessionLocal
from backend.models.user import User, UserRole, AccountStatus
from backend.core.security import hash_password


def create_admin():

    print("\n========== ADMIN ACCOUNT SETUP ==========\n")

    full_name = input("Enter Admin Name: ").strip()
    email = input("Enter Admin Email: ").strip().lower()

    password = getpass.getpass("Enter Admin Password: ")
    confirm_password = getpass.getpass("Confirm Admin Password: ")

    if not full_name or not email:
        print("Name and email cannot be empty.")
        return

    if len(password) < 8:
        print("Password must contain at least 8 characters.")
        return

    if password != confirm_password:
        print("Passwords do not match.")
        return

    db = SessionLocal()

    try:
        existing_admin = db.query(User).filter(
            User.email == email
        ).first()

        if existing_admin:
            print("An account with this email already exists.")
            print("No changes were made.")
            return

        admin = User(
            full_name=full_name,
            email=email,
            phone=None,
            hashed_password=hash_password(password),
            role=UserRole.ADMIN,
            status=AccountStatus.ACTIVE,
            is_verified=True
        )

        db.add(admin)
        db.commit()

        print("\nADMIN ACCOUNT CREATED SUCCESSFULLY!")
        print("Admin Email:", email)
        print("Admin Role: ADMIN")

    except Exception as error:
        db.rollback()
        print("Admin creation failed:", error)

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
    