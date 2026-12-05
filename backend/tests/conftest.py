"""Shared fixtures for Nestora API tests.

Tests run against a dedicated scratch Postgres (default:
127.0.0.1:55433/nestora_test). Override with NESTORA_TEST_DB_URL. The
DATABASE_URL / KYC_ENCRYPTION_KEY env vars are set *before* any `app.*`
import so `app.config.settings` (and therefore the app's engine) point at
the scratch DB. Real JWTs are minted with the app's own token helper, so
no auth dependencies are mocked.
"""

import os
import sys
import uuid

import pytest
from cryptography.fernet import Fernet

# Must happen before importing anything from `app`.
SCRATCH_DB_URL = os.environ.get(
    "NESTORA_TEST_DB_URL",
    "postgresql+psycopg://postgres@127.0.0.1:55433/nestora_test",
)
os.environ["DATABASE_URL"] = SCRATCH_DB_URL
os.environ.setdefault("KYC_ENCRYPTION_KEY", Fernet.generate_key().decode())

# Make `import app` work regardless of pytest's rootdir.
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import text  # noqa: E402

from app.auth import create_access_token  # noqa: E402
from app.database import SessionLocal  # noqa: E402
from app.models import (  # noqa: E402
    BrokerProfile,
    BrokerVerification,
    Enquiry,
    EnquiryActivity,
    KycDocument,
    Property,
    PropertyPhoto,
    User,
)
from app.main import app  # noqa: E402

# Tables to wipe between tests (child -> parent order; CASCADE covers the rest).
_TRUNCATE = ",".join(
    [
        "enquiry_activities",
        "enquiries",
        "enquiry_followups",
        "kyc_documents",
        "property_photos",
        "broker_verifications",
        "broker_profiles",
        "properties",
        "users",
    ]
)


@pytest.fixture(scope="session")
def client():
    # TestClient context triggers the lifespan, which runs
    # Base.metadata.create_all on the scratch DB.
    with TestClient(app) as c:
        yield c


@pytest.fixture()
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture(autouse=True)
def _clean_db(db):
    db.execute(text(f"TRUNCATE TABLE {_TRUNCATE} RESTART IDENTITY CASCADE"))
    db.commit()
    yield


def make_user(db, role="customer", name=None):
    user = User(
        full_name=name or f"{role}-{uuid.uuid4().hex[:8]}",
        email=f"{uuid.uuid4()}@nestora.test",
        role=role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def make_verified_broker(db, name=None):
    user = make_user(db, role="broker", name=name)
    profile = BrokerProfile(user_id=user.id, is_verified=True, is_active=True)
    db.add(profile)
    db.commit()
    db.refresh(profile)
    verification = BrokerVerification(broker_id=profile.id, status="verified")
    db.add(verification)
    db.commit()
    return user, profile


def make_unverified_broker(db):
    user, profile = make_verified_broker(db)
    verification = db.query(BrokerVerification).filter(
        BrokerVerification.broker_id == profile.id
    ).first()
    verification.status = "under_review"
    db.commit()
    return user, profile


def make_property(db, broker, status="available"):
    prop = Property(
        title="Test 2BHK Flat",
        property_type="2_bhk",
        price=5000000,
        address="12 Test Street, Pune",
        pincode="411001",
        status=status,
        created_by=broker.id,
    )
    db.add(prop)
    db.commit()
    db.refresh(prop)
    return prop


def make_enquiry(db, customer, property_, status="new", broker=None):
    enquiry = Enquiry(
        customer_id=customer.id,
        property_id=property_.id,
        assigned_broker_id=broker.id if broker else None,
        status=status,
        customer_message="Interested, please call.",
    )
    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)
    return enquiry


def auth_headers(user, role=None):
    token = create_access_token(str(user.id), role or user.role)
    return {"Authorization": f"Bearer {token}"}
