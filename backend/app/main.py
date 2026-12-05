from fastapi import Depends, FastAPI, File, HTTPException, UploadFile , status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session
from typing import List
from app.models import User
from app.schemas.user import UserCreate, UserResponse
from fastapi.responses import Response
from io import BytesIO
from PIL import Image, UnidentifiedImageError
from contextlib import asynccontextmanager
from app.database import Base, engine
import app.models
from app.models.property_photo import PropertyPhoto
from app.storage import upload_photo, delete_photo, get_photos_bucket
from sqlalchemy.exc import IntegrityError
import uuid
from typing import List
from app.models import (
    User,
    Property,
    BrokerProfile,
    BrokerVerification,
    Enquiry,
    EnquiryActivity,
    VerificationStatus,
    KycDocument,

)
from app.models import VerificationStatus
from app.security.kyc_encryption import encrypt_kyc_document
from app.models.kyc_document import KycDocument
from app.security.kyc_encryption import decrypt_kyc_document
from sqlalchemy import select

from app.models import Property


from app.database import get_db

from app.schemas.property import (
    PropertyCreate,
    PropertyResponse,
    PropertyUpdate,
    PropertyReview,
)


from sqlalchemy.exc import IntegrityError

from app.auth import create_access_token, hash_password, verify_password
from app.dependencies import get_current_user, get_verified_broker,  get_admin_user
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse

from datetime import datetime, timezone

from app.schemas import (
    BrokerVerificationSubmit,
    BrokerVerificationReview,
    EnquiryCreate,
    EnquiryResponse,
    EnquiryStatusUpdate,
    )

from app import enquiry_status

from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

from app.schemas.auth import GoogleLoginRequest
from app.config import settings

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Nestora API",
    description="Backend API for the Nestora property marketplace",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def read_root():
    return {
        "message": "Welcome to Nestora API",
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
    }


@app.get("/db-health")
def database_health(db: Session = Depends(get_db)):
    result = db.execute(text("SELECT 1")).scalar_one()

    return {
        "status": "connected",
       "database": "PostgreSQL",
        "test_query": result,
    }
@app.get("/properties", response_model=List[PropertyResponse])
def get_properties(db: Session = Depends(get_db)):
    statement = (
        select(Property)
        .join(User, Property.created_by == User.id)
        .join(BrokerProfile, BrokerProfile.user_id == User.id)
        .join(
            BrokerVerification,
            BrokerVerification.broker_id == BrokerProfile.id,
        )
        .where(
            User.role == "broker",
            BrokerProfile.is_verified.is_(True),
            BrokerProfile.is_active.is_(True),
            BrokerVerification.status == "verified",
            Property.status == "available",
        )
        .order_by(Property.created_at.desc())
    )

    properties = db.scalars(statement).all()
    return properties
@app.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    if user_data.role not in ["customer", "broker"]:
        raise HTTPException(
            status_code=400,
            detail="Role must be customer or broker.",
        )

    user = User(
        full_name=user_data.full_name,
        email=user_data.email,
        phone=user_data.phone,
        role=user_data.role,
        pincode=user_data.pincode,
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A user with this email or phone already exists.",
        )

    return user

@app.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "admin" and current_user.id != user_id:
        raise HTTPException(
            status_code=403,
            detail="You can only access your own user profile.",
        )

    user = db.get(User, user_id)

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    return user


@app.get("/properties/my", response_model=list[PropertyResponse])
def get_my_properties(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_verified_broker),
):
    properties = (
        db.query(Property)
        .filter(Property.created_by == current_user.id)
        .order_by(Property.created_at.desc())
        .all()
    )

    return properties
@app.put("/properties/{property_id}", response_model=PropertyResponse)
def update_property(
    property_id: uuid.UUID,
    property_data: PropertyUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_verified_broker),
):
    property = db.get(Property, property_id)

    if property is None:
        raise HTTPException(
            status_code=404,
            detail="Property not found.",
        )

    if property.created_by != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only update your own properties.",
        )

    update_data = property_data.model_dump(exclude_unset=True)

    if update_data:
        for field, value in update_data.items():
            setattr(property, field, value)

        # Any edit requires admin review again.
        property.status = "pending_review"
        property.moderation_reason = None

    db.commit()
    db.refresh(property)

    return property

@app.post("/properties", response_model=PropertyResponse, status_code=201)
def create_property(
    property_data: PropertyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_verified_broker),
):
    property = Property(
        title=property_data.title,
        description=property_data.description,
        property_type=property_data.property_type,
        price=property_data.price,
        address=property_data.address,
        pincode=property_data.pincode,
        created_by=current_user.id,
        status="pending_review",
    )

    db.add(property)
    db.commit()
    db.refresh(property)

    return property


ALLOWED_PROPERTY_PHOTO_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}

MAX_PROPERTY_PHOTO_SIZE = 10 * 1024 * 1024
MAX_PROPERTY_PHOTOS = 10


@app.post("/properties/{property_id}/photos", status_code=201)
async def upload_property_photos(
    property_id: uuid.UUID,
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_verified_broker),
):
    property = db.get(Property, property_id)

    if property is None:
        raise HTTPException(
            status_code=404,
            detail="Property not found.",
        )

    if property.created_by != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only upload photos to your own properties.",
        )

    if not files:
        raise HTTPException(
            status_code=400,
            detail="Select at least one photo.",
        )

    existing_count = (
        db.query(PropertyPhoto)
        .filter(PropertyPhoto.property_id == property_id)
        .count()
    )

    if existing_count + len(files) > MAX_PROPERTY_PHOTOS:
        raise HTTPException(
            status_code=400,
            detail=f"A property can have a maximum of {MAX_PROPERTY_PHOTOS} photos.",
        )

    validated_files = []

    for file in files:
        if file.content_type not in ALLOWED_PROPERTY_PHOTO_TYPES:
            raise HTTPException(
                status_code=400,
                detail="Only JPEG, PNG, and WebP images are allowed.",
            )

        data = await file.read(MAX_PROPERTY_PHOTO_SIZE + 1)

        if not data:
            raise HTTPException(
                status_code=400,
                detail="An uploaded photo is empty.",
            )

        if len(data) > MAX_PROPERTY_PHOTO_SIZE:
            raise HTTPException(
                status_code=400,
                detail="Each photo must be 10 MB or smaller.",
            )

        try:
            with Image.open(BytesIO(data)) as image:
                image.verify()

            with Image.open(BytesIO(data)) as image:
                actual_content_type = {
                    "JPEG": "image/jpeg",
                    "PNG": "image/png",
                    "WEBP": "image/webp",
                }.get(image.format)

        except (UnidentifiedImageError, OSError, ValueError):
            actual_content_type = None

        if actual_content_type != file.content_type:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is not a valid image of the declared type.",
            )

        validated_files.append({
            "data": data,
            "content_type": actual_content_type,
            "extension": ALLOWED_PROPERTY_PHOTO_TYPES[actual_content_type],
        })

    uploaded_objects = []
    created_photos = []

    try:
        for index, photo in enumerate(validated_files):
            object_name = (
                f"properties/{property_id}/{uuid.uuid4().hex}.{photo['extension']}"
            )

            upload_photo(
                BytesIO(photo["data"]),
                object_name,
                photo["content_type"],
            )

            uploaded_objects.append(object_name)

            photo_record = PropertyPhoto(
                property_id=property_id,
                object_name=object_name,
                content_type=photo["content_type"],
                size_bytes=len(photo["data"]),
                display_order=existing_count + index,
            )

            db.add(photo_record)
            created_photos.append(photo_record)

        # New photos require admin review before public display.
        property.status = "pending_review"
        property.moderation_reason = None

        db.commit()

        for photo_record in created_photos:
            db.refresh(photo_record)

    except Exception:
        db.rollback()

        for object_name in uploaded_objects:
            try:
                delete_photo(object_name)
            except Exception:
                pass

        raise HTTPException(
            status_code=500,
            detail="Unable to save property photos. Please try again.",
        )

    return {
        "message": "Property photos uploaded successfully.",
        "photos": [
            {
                "id": str(photo.id),
                "content_type": photo.content_type,
                "size_bytes": photo.size_bytes,
                "display_order": photo.display_order,
            }
            for photo in created_photos
        ],
    }


@app.get("/properties/{property_id}/photos")
def get_property_photos(
    property_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    property = db.get(Property, property_id)

    if property is None or property.status != "available":
        raise HTTPException(
            status_code=404,
            detail="Property not found.",
        )

    photos = (
        db.query(PropertyPhoto)
        .filter(PropertyPhoto.property_id == property_id)
        .order_by(PropertyPhoto.display_order.asc())
        .all()
    )

    return [
        {
            "id": str(photo.id),
            "url": f"/properties/{property_id}/photos/{photo.id}",
            "display_order": photo.display_order,
        }
        for photo in photos
    ]


@app.get("/properties/{property_id}/photos/{photo_id}")
def get_property_photo(
    property_id: uuid.UUID,
    photo_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    property = db.get(Property, property_id)

    if property is None or property.status != "available":
        raise HTTPException(
            status_code=404,
            detail="Photo not found.",
        )

    photo = (
        db.query(PropertyPhoto)
        .filter(
            PropertyPhoto.id == photo_id,
            PropertyPhoto.property_id == property_id,
        )
        .first()
    )

    if photo is None:
        raise HTTPException(
            status_code=404,
            detail="Photo not found.",
        )

    try:
        image_data = (
            get_photos_bucket()
            .blob(photo.object_name)
            .download_as_bytes()
        )
    except Exception:
        raise HTTPException(
            status_code=404,
            detail="Photo file not found.",
        )

    return Response(
        content=image_data,
        media_type=photo.content_type,
        headers={
            "Cache-Control": "public, max-age=3600",
            "X-Content-Type-Options": "nosniff",
        },
    )


@app.get("/admin/properties/{property_id}/photos")
def get_admin_property_photos(
    property_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    property = db.get(Property, property_id)
    if property is None:
        raise HTTPException(status_code=404, detail="Property not found.")

    photos = (
        db.query(PropertyPhoto)
        .filter(PropertyPhoto.property_id == property_id)
        .order_by(PropertyPhoto.display_order.asc())
        .all()
    )
    return [
        {"id": str(photo.id), "display_order": photo.display_order}
        for photo in photos
    ]


@app.get("/admin/properties/{property_id}/photos/{photo_id}")
def get_admin_property_photo(
    property_id: uuid.UUID,
    photo_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    property = db.get(Property, property_id)
    if property is None:
        raise HTTPException(status_code=404, detail="Property not found.")

    photo = (
        db.query(PropertyPhoto)
        .filter(
            PropertyPhoto.id == photo_id,
            PropertyPhoto.property_id == property_id,
        )
        .first()
    )
    if photo is None:
        raise HTTPException(status_code=404, detail="Photo not found.")

    try:
        image_data = get_photos_bucket().blob(photo.object_name).download_as_bytes()
    except Exception:
        raise HTTPException(status_code=404, detail="Photo file not found.")

    return Response(
        content=image_data,
        media_type=photo.content_type,
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


@app.get("/admin/properties", response_model=list[PropertyResponse])
def get_admin_properties(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    properties = (
        db.query(Property)
        .order_by(Property.created_at.desc())
        .all()
    )

    return properties


@app.patch(
    "/admin/properties/{property_id}/review",
    response_model=PropertyResponse,
)
def review_property(
    property_id: uuid.UUID,
    review_data: PropertyReview,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    property = db.get(Property, property_id)

    if property is None:
        raise HTTPException(
            status_code=404,
            detail="Property not found.",
        )

    if property.status != "pending_review":
        raise HTTPException(
            status_code=400,
            detail="Only properties pending review can be approved or rejected.",
        )

    if review_data.status not in ["available", "rejected"]:
        raise HTTPException(
            status_code=400,
            detail="Review status must be available or rejected.",
        )

    if (
        review_data.status == "rejected"
        and not review_data.moderation_reason
    ):
        raise HTTPException(
            status_code=400,
            detail="A rejection reason is required.",
        )

    property.status = review_data.status
    property.moderation_reason = (
        review_data.moderation_reason
        if review_data.status == "rejected"
        else None
    )

    db.commit()
    db.refresh(property)

    return property

@app.post("/auth/register", response_model=TokenResponse, status_code=201)
def register(
    register_data: RegisterRequest,
    db: Session = Depends(get_db),
):
    existing_user = db.query(User).filter(
        User.email == register_data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="A user with this email already exists.",
        )

    if register_data.role not in ["customer", "broker"]:
        raise HTTPException(
            status_code=400,
            detail="Role must be customer or broker.",
        )

    user = User(
        full_name=register_data.full_name,
        email=register_data.email,
        password_hash=hash_password(register_data.password),
        role=register_data.role,
    )

    db.add(user)

    try:
        db.flush()

        if register_data.role == "broker":
            broker_profile = BrokerProfile(
                user_id=user.id,
                is_verified=False,
                is_active=True,
            )

            db.add(broker_profile)
            db.flush()

            broker_verification = BrokerVerification(
                broker_id=broker_profile.id,
                status=VerificationStatus.NOT_SUBMITTED.value,
            )

            db.add(broker_verification)

        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to create user.",
        )

    access_token = create_access_token(
        user_id=str(user.id),
        role=user.role,
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_id": str(user.id),
        "role": user.role,
    }

@app.post("/auth/login", response_model=TokenResponse)
def login(
    login_data: LoginRequest,
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(
        User.email == login_data.email
    ).first()

    if user is None or not user.password_hash:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
        )

    if not verify_password(
        login_data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
        )

    access_token = create_access_token(
        user_id=str(user.id),
        role=user.role,
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_id": str(user.id),
        "role": user.role,
    }


@app.post("/auth/google", response_model=TokenResponse)
def google_login(
    login_data: GoogleLoginRequest,
    db: Session = Depends(get_db),
):
    # Google OAuth must be configured before this endpoint can be used.
    if not settings.google_client_id:
        raise HTTPException(
            status_code=503,
            detail="Google sign-in is not configured.",
        )

    # Verify the Google ID token on the backend.
    try:
       allowed_google_client_ids = [
          client_id
          for client_id in [
             settings.google_client_id,
            settings.google_android_client_id,
            ]
          if client_id
]

       if not allowed_google_client_ids:
           raise HTTPException(
              status_code=503,
               detail="Google sign-in is not configured.",
            )

       google_user = id_token.verify_oauth2_token(
    login_data.id_token,
    google_requests.Request(),
    audience=allowed_google_client_ids,
)
    except ValueError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired Google ID token.",
        )

    # Only accept verified Google email addresses.
    if google_user.get("email_verified") is not True:
        raise HTTPException(
            status_code=401,
            detail="Your Google email must be verified.",
        )

    google_subject = google_user.get("sub")
    email = google_user.get("email")

    if not google_subject or not email:
        raise HTTPException(
            status_code=401,
            detail="Google account information is incomplete.",
        )

    # First, look for an account already linked to this Google identity.
    user = db.query(User).filter(
        User.google_subject == google_subject
    ).first()

    if user:
        if user.role != "customer":
            raise HTTPException(
                status_code=403,
                detail="Google sign-in is only available for customers.",
            )

    else:
        # Never silently link Google to an existing password account.
        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail=(
                    "An account with this email already exists. "
                    "Please sign in using your existing login method."
                ),
            )

        # Create a new customer account.
        full_name = (
            google_user.get("name")
            or email.split("@")[0]
        )

        user = User(
            full_name=full_name[:150],
            email=email,
            google_subject=google_subject,
            password_hash=None,
            role="customer",
        )

        db.add(user)

        try:
            db.commit()
            db.refresh(user)
        except IntegrityError:
            db.rollback()
            raise HTTPException(
                status_code=409,
                detail=(
                    "Unable to create the account. "
                    "Please try signing in again."
                ),
            )

    # Issue the same Nestora JWT used by password login.
    access_token = create_access_token(
        user_id=str(user.id),
        role=user.role,
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_id": str(user.id),
        "role": user.role,
    }

@app.get("/auth/me")
def get_me(
    current_user: User = Depends(get_current_user),
):
    return {
        "id": str(current_user.id),
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role,
        "phone": current_user.phone,
        "phone_verified": current_user.phone_verified,
        "pincode": current_user.pincode,
    }

@app.post("/broker/verification/submit")
def submit_broker_verification(
    verification_data: BrokerVerificationSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "broker":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only brokers can submit verification.",
        )

    broker_profile = (
        db.query(BrokerProfile)
        .filter(BrokerProfile.user_id == current_user.id)
        .first()
    )

    if broker_profile is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Broker profile not found.",
        )

    verification = (
        db.query(BrokerVerification)
        .filter(BrokerVerification.broker_id == broker_profile.id)
        .first()
    )

    if verification is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Broker verification record not found.",
        )

    if verification.status == "under_review":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Broker verification is already under review.",
        )

    if verification.status == "verified":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Broker is already verified.",
        )
    required_document_types = {
        "pan",
        "aadhaar_front",
        "aadhaar_back",
        "selfie",
    }

    uploaded_document_types = {
        document.document_type
        for document in (
            db.query(KycDocument)
            .filter(KycDocument.verification_id == verification.id)
            .all()
        )
    }

    missing_documents = required_document_types - uploaded_document_types

    if missing_documents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "message": "All required KYC documents must be uploaded before submission.",
                "missing_documents": sorted(missing_documents),
            },
        )



    verification.pan_number = verification_data.pan_number
    verification.business_name = verification_data.business_name
    verification.rera_registration_number = (
        verification_data.rera_registration_number
    )
    verification.firm_name = verification_data.firm_name
    verification.latitude = verification_data.latitude
    verification.longitude = verification_data.longitude

    verification.status = "under_review"
    verification.submitted_at = datetime.now(timezone.utc)
    verification.rejection_reason = None

    db.commit()
    db.refresh(verification)

    return {
        "message": "Broker verification submitted successfully.",
        "status": verification.status,
        "submitted_at": verification.submitted_at,
    }

ALLOWED_KYC_DOCUMENT_TYPES = {
    "pan",
    "aadhaar_front",
    "aadhaar_back",
    "selfie",
}

ALLOWED_KYC_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}

MAX_KYC_DOCUMENT_SIZE = 8 * 1024 * 1024


@app.post("/broker/verification/documents/{document_type}")
async def upload_kyc_document(
    document_type: str,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "broker":
        raise HTTPException(
            status_code=403,
            detail="Only brokers can upload KYC documents.",
        )

    if document_type not in ALLOWED_KYC_DOCUMENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Invalid KYC document type.",
        )

    if file.content_type not in ALLOWED_KYC_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Only JPEG, PNG, and WebP images are allowed.",
        )

    broker_profile = (
        db.query(BrokerProfile)
        .filter(BrokerProfile.user_id == current_user.id)
        .first()
    )

    if broker_profile is None:
        raise HTTPException(
            status_code=404,
            detail="Broker profile not found.",
        )

    verification = (
        db.query(BrokerVerification)
        .filter(
            BrokerVerification.broker_id == broker_profile.id
        )
        .first()
    )

    if verification is None:
        raise HTTPException(
            status_code=404,
            detail="Broker verification not found.",
        )

    if verification.status in {"verified", "suspended"}:
        raise HTTPException(
            status_code=400,
            detail="Documents cannot be changed for this verification status.",
        )

    data = await file.read()

    if not data:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty.",
        )

    if len(data) > MAX_KYC_DOCUMENT_SIZE:
        raise HTTPException(
            status_code=400,
            detail="KYC document must be 8 MB or smaller.",
        )

    try:
        with Image.open(BytesIO(data)) as image:
            image.verify()

        with Image.open(BytesIO(data)) as image:
            actual_content_type = {
                "JPEG": "image/jpeg",
                "PNG": "image/png",
                "WEBP": "image/webp",
            }.get(image.format)

    except (UnidentifiedImageError, OSError, ValueError):
        actual_content_type = None

    if actual_content_type is None or actual_content_type != file.content_type:
        raise HTTPException(
            status_code=400,
            detail="File content must match a valid JPEG, PNG, or WebP image.",
        )

    encrypted_data = encrypt_kyc_document(data)

    existing_document = (
        db.query(KycDocument)
        .filter(
            KycDocument.verification_id == verification.id,
            KycDocument.document_type == document_type,
        )
        .first()
    )

    if existing_document:
        existing_document.encrypted_data = encrypted_data
        existing_document.content_type = file.content_type
    else:
        db.add(
            KycDocument(
                verification_id=verification.id,
                document_type=document_type,
                encrypted_data=encrypted_data,
                content_type=file.content_type,
            )
        )

    db.commit()

    return {
        "message": "KYC document uploaded successfully.",
        "document_type": document_type,
    }



@app.post("/enquiries", response_model=EnquiryResponse, status_code=201)
def create_enquiry(
    enquiry_data: EnquiryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "customer":
        raise HTTPException(
            status_code=403,
            detail="Only customers can create enquiries.",
        )

    property = db.get(Property, enquiry_data.property_id)

    if property is None:
        raise HTTPException(
            status_code=404,
            detail="Property not found.",
        )

    if property.status != "available":
        raise HTTPException(
            status_code=400,
            detail="This property is not currently available.",
        )

    broker_profile = (
        db.query(BrokerProfile)
        .filter(BrokerProfile.user_id == property.created_by)
        .first()
    )

    if (
        broker_profile is None
        or not broker_profile.is_active
        or not broker_profile.is_verified
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "This property's broker is not currently eligible "
                "to receive enquiries."
            ),
        )

    verification = (
        db.query(BrokerVerification)
        .filter(BrokerVerification.broker_id == broker_profile.id)
        .first()
    )

    if verification is None or verification.status != "verified":
        raise HTTPException(
            status_code=400,
            detail=(
                "This property's broker is not currently eligible "
                "to receive enquiries."
            ),
        )






    enquiry = Enquiry(
    customer_id=current_user.id,
    property_id=property.id,
    assigned_broker_id=None,
    status="new",
    customer_message=enquiry_data.customer_message,
)

    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)

    return enquiry



@app.get("/admin/enquiries", response_model=list[EnquiryResponse])
def get_admin_enquiries(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    enquiries = (
        db.query(Enquiry)
        .order_by(Enquiry.created_at.desc())
        .all()
    )

    results = []

    for enquiry in enquiries:
        customer = db.get(User, enquiry.customer_id)
        property_data = db.get(Property, enquiry.property_id)
        assigned_broker = (
            db.get(User, enquiry.assigned_broker_id)
            if enquiry.assigned_broker_id
            else None
        )

        broker_profile = None
        if assigned_broker:
            broker_profile = (
                db.query(BrokerProfile)
                .filter(BrokerProfile.user_id == assigned_broker.id)
                .first()
            )

        results.append(
            {
                "id": enquiry.id,
                "customer_id": enquiry.customer_id,
                "property_id": enquiry.property_id,
                "assigned_broker_id": enquiry.assigned_broker_id,
                "status": enquiry.status,
                "customer_message": enquiry.customer_message,
                "created_at": enquiry.created_at,
                "closed_at": enquiry.closed_at,
                "customer_name": customer.full_name if customer else None,
                "customer_email": customer.email if customer else None,
                "customer_phone": customer.phone if customer else None,
                "property_title": property_data.title if property_data else None,
                "property_type": property_data.property_type if property_data else None,
                "property_price": property_data.price if property_data else None,
                "property_address": property_data.address if property_data else None,
                "property_pincode": property_data.pincode if property_data else None,
                "property_status": property_data.status if property_data else None,
                "assigned_broker_name": (
                    assigned_broker.full_name if assigned_broker else None
                ),
                "assigned_broker_business_name": (
                    broker_profile.business_name if broker_profile else None
                ),
            }
        )

    return results


@app.get("/admin/enquiries/{enquiry_id}/broker-recommendations")
def get_broker_recommendations(
    enquiry_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    enquiry = db.get(Enquiry, enquiry_id)

    if enquiry is None:
        raise HTTPException(
            status_code=404,
            detail="Enquiry not found.",
        )

    property_data = db.get(Property, enquiry.property_id)

    if property_data is None:
        raise HTTPException(
            status_code=404,
            detail="Property not found.",
        )

    property_pincode = (property_data.pincode or "").strip()

    eligible_brokers = (
        db.query(User, BrokerProfile, BrokerVerification)
        .join(
            BrokerProfile,
            BrokerProfile.user_id == User.id,
        )
        .join(
            BrokerVerification,
            BrokerVerification.broker_id == BrokerProfile.id,
        )
        .filter(
            User.role == "broker",
            BrokerProfile.is_active.is_(True),
            BrokerProfile.is_verified.is_(True),
            BrokerVerification.status == VerificationStatus.VERIFIED.value,
        )
        .all()
    )

    recommendations = []

    for user, profile, verification in eligible_brokers:
        broker_pincode = (user.pincode or "").strip()
        pincode_match = bool(
            property_pincode
            and broker_pincode
            and property_pincode == broker_pincode
        )

        recommendations.append(
            {
                "user_id": str(user.id),
                "full_name": user.full_name,
                "email": user.email,
                "business_name": verification.business_name
                or profile.business_name,
                "registered_pincode": broker_pincode or None,
                "pincode_match": pincode_match,
                "match_reason": (
                    "Registered pincode match"
                    if pincode_match
                    else "No exact registered pincode match"
                ),
            }
        )

    recommendations.sort(
        key=lambda broker: (
            not broker["pincode_match"],
            (broker["full_name"] or "").lower(),
        )
    )

    return {
        "enquiry_id": str(enquiry.id),
        "property_id": str(property_data.id),
        "property_pincode": property_pincode or None,
        "matching_basis": "registered_pincode",
        "recommendations": recommendations,
    }


@app.patch("/admin/enquiries/{enquiry_id}/assign", response_model=EnquiryResponse)
def assign_enquiry_broker(
    enquiry_id: uuid.UUID,
    broker_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    enquiry = db.query(Enquiry).filter(
        Enquiry.id == enquiry_id
    ).first()

    if enquiry is None:
        raise HTTPException(
            status_code=404,
            detail="Enquiry not found",
        )

    broker = db.query(User).filter(
        User.id == broker_id
    ).first()

    if broker is None:
        raise HTTPException(
            status_code=404,
            detail="Broker not found",
        )

    if broker.role != "broker":
        raise HTTPException(
            status_code=400,
            detail="Selected user is not a broker",
        )

    broker_profile = (
        db.query(BrokerProfile)
        .filter(BrokerProfile.user_id == broker.id)
        .first()
    )

    if not broker_profile or not broker_profile.is_verified:
        raise HTTPException(
            status_code=400,
            detail="Broker is not verified",
        )

    verification = (
        db.query(BrokerVerification)
        .filter(
            BrokerVerification.broker_id == broker_profile.id,
            BrokerVerification.status == VerificationStatus.VERIFIED.value,
        )
        .first()
    )

    if not verification:
        raise HTTPException(
            status_code=400,
            detail="Broker does not have verified KYC",
        )

    previous_status = enquiry.status
    enquiry.assigned_broker_id = broker.id
    enquiry.status = "assigned"

    db.add(
        EnquiryActivity(
            enquiry_id=enquiry.id,
            performed_by=current_user.id,
            activity_type="status_change",
            old_status=previous_status,
            new_status="assigned",
            description=f"Assigned to {broker.full_name}",
        )
    )

    db.commit()
    db.refresh(enquiry)

    return enquiry


@app.get("/enquiries/my", response_model=list[EnquiryResponse])
def get_my_enquiries(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "customer":
        raise HTTPException(
            status_code=403,
            detail="Only customers can access their enquiries.",
        )

    enquiries = (
        db.query(Enquiry)
        .filter(Enquiry.customer_id == current_user.id)
        .order_by(Enquiry.created_at.desc())
        .all()
    )

    return enquiries


@app.get("/broker/enquiries", response_model=list[EnquiryResponse])
def get_broker_enquiries(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_verified_broker),
):
    enquiries = (
        db.query(Enquiry)
        .filter(Enquiry.assigned_broker_id == current_user.id)
        .order_by(Enquiry.created_at.desc())
        .all()
    )

    return enquiries


@app.get("/broker/enquiries/{enquiry_id}", response_model=EnquiryResponse)
def get_broker_enquiry(
    enquiry_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_verified_broker),
):
    enquiry = db.get(Enquiry, enquiry_id)

    if enquiry is None:
        raise HTTPException(
            status_code=404,
            detail="Enquiry not found.",
        )

    if enquiry.assigned_broker_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only access enquiries assigned to you.",
        )

    return enquiry


@app.patch(
    "/broker/enquiries/{enquiry_id}",
    response_model=EnquiryResponse,
)
def update_broker_enquiry_status(
    enquiry_id: uuid.UUID,
    update: EnquiryStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_verified_broker),
):
    """Let the assigned broker move their own enquiry along the lifecycle.

    Only valid broker transitions are allowed (see `app.enquiry_status`).
    A broker can never touch an enquiry that has not been assigned to them,
    and terminal states (`closed` / `rejected`) cannot be re-opened.

    Concurrency: the row is locked with `with_for_update()` before the
    status is read, so two simultaneous PATCHes from the same or different
    brokers cannot both read a stale status and commit an illegal
    transition — the second request re-evaluates against the value the
    first committed.
    """
    # `with_for_update()` serializes concurrent updates on this row
    # (Postgres `SELECT ... FOR UPDATE`), so the transition check below
    # runs against the latest committed status, not a stale snapshot.
    enquiry = (
        db.query(Enquiry)
        .filter(Enquiry.id == enquiry_id)
        .with_for_update()
        .first()
    )

    if enquiry is None:
        raise HTTPException(
            status_code=404,
            detail="Enquiry not found.",
        )

    if enquiry.assigned_broker_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only update enquiries assigned to you.",
        )

    target_status = enquiry_status.normalize_status(update.status)

    if not enquiry_status.is_valid_status(target_status):
        raise HTTPException(
            status_code=400,
            detail=f"Unknown enquiry status: {update.status!r}.",
        )

    # Invalid database values are never silently treated as valid lifecycle
    # states: a malformed stored status blocks the update with 409 so it
    # gets fixed intentionally, not overwritten.
    # Check EXACT stored value (not normalized) against canonical set.
    if enquiry.status not in enquiry_status.ALLOWED_STATUSES:
        raise HTTPException(
            status_code=409,
            detail=(
                "This enquiry has an invalid stored status and cannot be "
                "updated until it is corrected."
            ),
        )

    current_status = enquiry.status  # already canonical

    if not enquiry_status.can_broker_transition(
        current_status, target_status
    ):
        raise HTTPException(
            status_code=409,
            detail=(
                f"Cannot move enquiry from "
                f"{current_status or 'new'} to {target_status}."
            ),
        )

    previous_status = enquiry.status
    enquiry.status = target_status

    if target_status == "closed":
        enquiry.closed_at = datetime.now(timezone.utc)

    # Every status change gets an auditable description even when the
    # optional note is not supplied.
    default_description = (
        f"Status changed from {previous_status} to {target_status}."
    )
    note = update.note.strip() if update.note else ""
    description = (
        f"{default_description} Note: {note}" if note else default_description
    )

    db.add(
        EnquiryActivity(
            enquiry_id=enquiry.id,
            performed_by=current_user.id,
            activity_type="status_change",
            old_status=previous_status,
            new_status=target_status,
            description=description,
        )
    )

    db.commit()
    db.refresh(enquiry)

    return enquiry


@app.get("/broker/verification/status")
def get_broker_verification_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "broker":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only brokers can access verification status.",
        )

    broker_profile = (
        db.query(BrokerProfile)
        .filter(BrokerProfile.user_id == current_user.id)
        .first()
    )

    if broker_profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Broker profile not found.",
        )

    verification = (
        db.query(BrokerVerification)
        .filter(BrokerVerification.broker_id == broker_profile.id)
        .first()
    )

    if verification is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Broker verification record not found.",
        )


    return {
        "status": verification.status,
        "pan_number": verification.pan_number,
        "business_name": verification.business_name,
        "rera_registration_number": verification.rera_registration_number,
        "firm_name": verification.firm_name,
        "latitude": verification.latitude,
        "longitude": verification.longitude,
        "rejection_reason": verification.rejection_reason,
        "submitted_at": (
            verification.submitted_at.isoformat()
            if verification.submitted_at
            else None
        ),
        "reviewed_at": (
            verification.reviewed_at.isoformat()
            if verification.reviewed_at
            else None
        ),
        "verified_at": (
            verification.verified_at.isoformat()
            if verification.verified_at
            else None
        ),
        "uploaded_documents": [
            document.document_type
            for document in db.query(KycDocument)
            .filter(KycDocument.verification_id == verification.id)
            .all()
        ],
    }



@app.get("/admin/verifications")
def get_admin_verifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    verifications = (
        db.query(BrokerVerification, BrokerProfile, User)
        .join(
            BrokerProfile,
            BrokerVerification.broker_id == BrokerProfile.id,
        )
        .join(
            User,
            BrokerProfile.user_id == User.id,
        )
        .filter(
    BrokerVerification.status.in_([
        VerificationStatus.UNDER_REVIEW.value,
        VerificationStatus.VERIFIED.value,
        VerificationStatus.REJECTED.value,
    ])
)
        .order_by(BrokerVerification.submitted_at.asc())
        .all()
    )

    return [
        {
            "verification_id": str(verification.id),
            "broker_id": str(broker_profile.id),
            "user_id": str(user.id),
            "full_name": user.full_name,
            "email": user.email,
            "business_name": verification.business_name,
            "status": verification.status,
            "submitted_at": (
                verification.submitted_at.isoformat()
                if verification.submitted_at
                else None
            ),
        }
        for verification, broker_profile, user in verifications
    ]


@app.get("/admin/verifications/{verification_id}")
def get_admin_verification_detail(
    verification_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    verification = (
        db.query(BrokerVerification)
        .filter(BrokerVerification.id == verification_id)
        .first()
    )

    if verification is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Verification submission not found.",
        )

    broker_profile = (
        db.query(BrokerProfile)
        .filter(BrokerProfile.id == verification.broker_id)
        .first()
    )

    if broker_profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Broker profile not found.",
        )

    user = (
        db.query(User)
        .filter(User.id == broker_profile.user_id)
        .first()
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Broker user not found.",
        )

    return {
        "verification_id": str(verification.id),
        "broker_id": str(broker_profile.id),
        "user_id": str(user.id),
        "full_name": user.full_name,
        "email": user.email,
        "business_name": verification.business_name,
        "firm_name": verification.firm_name,
        "pan_number": verification.pan_number,
        "rera_registration_number": verification.rera_registration_number,
        "latitude": verification.latitude,
        "longitude": verification.longitude,
        "status": verification.status,
        "rejection_reason": verification.rejection_reason,
        "submitted_at": (
            verification.submitted_at.isoformat()
            if verification.submitted_at
            else None
        ),
        "reviewed_at": (
            verification.reviewed_at.isoformat()
            if verification.reviewed_at
            else None
        ),
        "verified_at": (
            verification.verified_at.isoformat()
            if verification.verified_at
            else None
        ),
    }



@app.get("/admin/verifications/{verification_id}/documents/{document_type}")
def get_kyc_document(
    verification_id: uuid.UUID,
    document_type: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required.",
        )

    allowed_types = {
        "pan",
        "aadhaar_front",
        "aadhaar_back",
        "selfie",
    }

    if document_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid KYC document type.",
        )

    document = (
        db.query(KycDocument)
        .filter(
            KycDocument.verification_id == verification_id,
            KycDocument.document_type == document_type,
        )
        .first()
    )

    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC document not found.",
        )

    try:
        decrypted_data = decrypt_kyc_document(document.encrypted_data)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to decrypt KYC document.",
        )

    return Response(
        content=decrypted_data,
        media_type=document.content_type,
        headers={
            "Cache-Control": "no-store",
            "Pragma": "no-cache",
        },
    )


@app.patch("/admin/verifications/{verification_id}/review")
def review_admin_verification(
    verification_id: uuid.UUID,
    review_data: BrokerVerificationReview,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    verification = (
        db.query(BrokerVerification)
        .filter(BrokerVerification.id == verification_id)
        .first()
    )

    if verification is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Verification submission not found.",
        )

    if verification.status != VerificationStatus.UNDER_REVIEW.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only submissions under review can be approved or rejected.",
        )

    if review_data.status not in [
        VerificationStatus.VERIFIED.value,
        VerificationStatus.REJECTED.value,
    ]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Review status must be verified or rejected.",
        )

    if (
        review_data.status == VerificationStatus.REJECTED.value
        and not review_data.rejection_reason
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A rejection reason is required.",
        )

    now = datetime.now(timezone.utc)

    verification.status = review_data.status
    verification.rejection_reason = (
        review_data.rejection_reason
        if review_data.status == VerificationStatus.REJECTED.value
        else None
    )
    verification.reviewed_by = current_user.id
    verification.reviewed_at = now
    verification.verified_at = (
        now
        if review_data.status == VerificationStatus.VERIFIED.value
        else None
    )

    broker_profile = (
        db.query(BrokerProfile)
        .filter(BrokerProfile.id == verification.broker_id)
        .first()
    )

    if broker_profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Broker profile not found.",
        )

    broker_profile.is_verified = (
        review_data.status == VerificationStatus.VERIFIED.value
    )

    db.commit()
    db.refresh(verification)

    return {
        "message": (
            "Broker verification approved."
            if review_data.status == VerificationStatus.VERIFIED.value
            else "Broker verification rejected."
        ),
        "status": verification.status,
        "reviewed_at": verification.reviewed_at.isoformat(),
    }
