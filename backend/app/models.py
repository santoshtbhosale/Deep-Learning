from datetime import datetime, timezone
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    public_id: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    mobile: Mapped[str] = mapped_column(String(20), unique=True, index=True)
    role: Mapped[str] = mapped_column(String(20), default="student")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    last_login: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    consent_status: Mapped[bool] = mapped_column(Boolean, default=False)
    consent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    deletion_requested_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    profiles: Mapped[list["StudentProfile"]] = relationship(back_populates="user")
    subscriptions: Mapped[list["Subscription"]] = relationship(back_populates="user")
    payments: Mapped[list["Payment"]] = relationship(back_populates="user")


class OtpChallenge(Base):
    __tablename__ = "otp_challenges"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    mobile: Mapped[str] = mapped_column(String(20), index=True)
    code_hash: Mapped[str] = mapped_column(String(128))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    consumed: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    admission_type: Mapped[str] = mapped_column(String(20), index=True)  # FE | DSE
    academic_year: Mapped[str] = mapped_column(String(16), default="2026-27")
    category: Mapped[str | None] = mapped_column(String(32), nullable=True)
    gender: Mapped[str | None] = mapped_column(String(16), nullable=True)
    domicile: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    location: Mapped[str | None] = mapped_column(String(64), nullable=True)
    home_university: Mapped[str | None] = mapped_column(String(128), nullable=True)
    ews: Mapped[bool] = mapped_column(Boolean, default=False)
    tfws: Mapped[bool] = mapped_column(Boolean, default=False)
    preferences: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user: Mapped[User] = relationship(back_populates="profiles")
    fe: Mapped["FeProfile | None"] = relationship(back_populates="profile", uselist=False)
    dse: Mapped["DseProfile | None"] = relationship(back_populates="profile", uselist=False)


class FeProfile(Base):
    __tablename__ = "fe_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("student_profiles.id"), unique=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    cet_percentile: Mapped[float | None] = mapped_column(Float, nullable=True)
    cet_rank: Mapped[int | None] = mapped_column(Integer, nullable=True)
    jee_percentile: Mapped[float | None] = mapped_column(Float, nullable=True)


    profile: Mapped[StudentProfile] = relationship(back_populates="fe")


class DseProfile(Base):
    __tablename__ = "dse_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    profile_id: Mapped[int] = mapped_column(ForeignKey("student_profiles.id"), unique=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    diploma_branch: Mapped[str | None] = mapped_column(String(128), nullable=True)
    diploma_percentage: Mapped[float | None] = mapped_column(Float, nullable=True)
    merit_rank: Mapped[int | None] = mapped_column(Integer, nullable=True)
    previous_qualification: Mapped[str | None] = mapped_column(String(128), nullable=True)
    eligibility_details: Mapped[str | None] = mapped_column(Text, nullable=True)

    profile: Mapped[StudentProfile] = relationship(back_populates="dse")


class College(Base):
    __tablename__ = "colleges"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    college_id: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    college_name: Mapped[str] = mapped_column(String(256), index=True)
    university: Mapped[str] = mapped_column(String(128))
    city: Mapped[str] = mapped_column(String(64), index=True)
    district: Mapped[str] = mapped_column(String(64), index=True)
    college_type: Mapped[str] = mapped_column(String(32))
    is_demo: Mapped[bool] = mapped_column(Boolean, default=True)


class Branch(Base):
    __tablename__ = "branches"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    branch_id: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    branch_name: Mapped[str] = mapped_column(String(128), index=True)
    branch_code: Mapped[str] = mapped_column(String(32))
    admission_types: Mapped[str] = mapped_column(String(32), default="FE,DSE")


class FeCutoff(Base):
    __tablename__ = "fe_cutoffs"
    __table_args__ = (
        UniqueConstraint(
            "year",
            "cap_round",
            "college_id",
            "branch_id",
            "category",
            "quota",
            name="uq_fe_cutoff",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    year: Mapped[int] = mapped_column(Integer, index=True)
    academic_year: Mapped[str] = mapped_column(String(16))
    cap_round: Mapped[int] = mapped_column(Integer, index=True)
    college_id: Mapped[str] = mapped_column(String(32), index=True)
    branch_id: Mapped[str] = mapped_column(String(32), index=True)
    category: Mapped[str] = mapped_column(String(32), index=True)
    quota: Mapped[str] = mapped_column(String(32), default="GOPENH")
    cutoff: Mapped[float] = mapped_column(Float)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=True)


class DseCutoff(Base):
    __tablename__ = "dse_cutoffs"
    __table_args__ = (
        UniqueConstraint(
            "year",
            "cap_round",
            "college_id",
            "branch_id",
            "category",
            name="uq_dse_cutoff",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    year: Mapped[int] = mapped_column(Integer, index=True)
    academic_year: Mapped[str] = mapped_column(String(16))
    cap_round: Mapped[int] = mapped_column(Integer, index=True)
    college_id: Mapped[str] = mapped_column(String(32), index=True)
    branch_id: Mapped[str] = mapped_column(String(32), index=True)
    category: Mapped[str] = mapped_column(String(32), index=True)
    cutoff: Mapped[float] = mapped_column(Float)
    merit_criteria: Mapped[str] = mapped_column(String(64), default="diploma_percentage")
    is_demo: Mapped[bool] = mapped_column(Boolean, default=True)


class SeatMatrix(Base):
    __tablename__ = "seat_matrix"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    admission_type: Mapped[str] = mapped_column(String(20), index=True)
    academic_year: Mapped[str] = mapped_column(String(16))
    college_id: Mapped[str] = mapped_column(String(32), index=True)
    branch_id: Mapped[str] = mapped_column(String(32), index=True)
    category: Mapped[str] = mapped_column(String(32))
    seats: Mapped[int] = mapped_column(Integer)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=True)


class CapRule(Base):
    __tablename__ = "cap_rules"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    admission_type: Mapped[str] = mapped_column(String(20), index=True)
    academic_year: Mapped[str] = mapped_column(String(16))
    cap_round: Mapped[int] = mapped_column(Integer)
    rule_code: Mapped[str] = mapped_column(String(64))
    rule: Mapped[str] = mapped_column(Text)
    source: Mapped[str] = mapped_column(String(256))
    effective_date: Mapped[str] = mapped_column(String(32))
    is_demo: Mapped[bool] = mapped_column(Boolean, default=True)


class Analysis(Base):
    __tablename__ = "analyses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    public_id: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    admission_type: Mapped[str] = mapped_column(String(20), index=True)
    academic_year: Mapped[str] = mapped_column(String(16), default="2026-27")
    cap_round: Mapped[int | None] = mapped_column(Integer, nullable=True)
    compare_all_rounds: Mapped[bool] = mapped_column(Boolean, default=False)
    max_options: Mapped[int] = mapped_column(Integer, default=20)
    preferred_branch: Mapped[str | None] = mapped_column(String(128), nullable=True)
    preferred_location: Mapped[str | None] = mapped_column(String(64), nullable=True)
    college_type: Mapped[str | None] = mapped_column(String(32), nullable=True)
    hostel_required: Mapped[bool] = mapped_column(Boolean, default=False)
    fee_preference: Mapped[str | None] = mapped_column(String(32), nullable=True)
    strategy: Mapped[str | None] = mapped_column(String(32), nullable=True)
    status: Mapped[str] = mapped_column(String(32), default="draft")
    name: Mapped[str | None] = mapped_column(String(128), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class StudentOption(Base):
    __tablename__ = "student_options"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    analysis_id: Mapped[int] = mapped_column(ForeignKey("analyses.id"), index=True)
    preference_number: Mapped[int] = mapped_column(Integer)
    college_id: Mapped[str] = mapped_column(String(32), index=True)
    branch_id: Mapped[str] = mapped_column(String(32), index=True)
    locked_by_student: Mapped[bool] = mapped_column(Boolean, default=True)


class Prediction(Base):
    __tablename__ = "predictions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    analysis_id: Mapped[int] = mapped_column(ForeignKey("analyses.id"), index=True)
    college_id: Mapped[str] = mapped_column(String(32))
    branch_id: Mapped[str] = mapped_column(String(32))
    cap_round: Mapped[int] = mapped_column(Integer)
    probability: Mapped[float] = mapped_column(Float)
    risk: Mapped[str] = mapped_column(String(16))
    model_version: Mapped[str] = mapped_column(String(32))
    factors: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)


class RecommendedOrder(Base):
    __tablename__ = "recommended_orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    analysis_id: Mapped[int] = mapped_column(ForeignKey("analyses.id"), index=True)
    college_id: Mapped[str] = mapped_column(String(32))
    branch_id: Mapped[str] = mapped_column(String(32))
    recommended_rank: Mapped[int] = mapped_column(Integer)
    score: Mapped[float] = mapped_column(Float)
    explanation: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    student_overridden: Mapped[bool] = mapped_column(Boolean, default=False)


class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    gateway: Mapped[str] = mapped_column(String(32), default="razorpay")
    payment_id: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    order_id: Mapped[str] = mapped_column(String(128), unique=True, index=True)
    amount: Mapped[int] = mapped_column(Integer)
    currency: Mapped[str] = mapped_column(String(8), default="INR")
    status: Mapped[str] = mapped_column(String(32), default="created")
    purchased_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    raw_payload: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)

    user: Mapped[User] = relationship(back_populates="payments")


class Subscription(Base):
    __tablename__ = "subscriptions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    plan: Mapped[str] = mapped_column(String(64))
    status: Mapped[str] = mapped_column(String(32), default="active")
    start_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    end_date: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    user: Mapped[User] = relationship(back_populates="subscriptions")


class AppSetting(Base):
    __tablename__ = "app_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    key: Mapped[str] = mapped_column(String(64), unique=True)
    value: Mapped[str] = mapped_column(Text)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    actor_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    action: Mapped[str] = mapped_column(String(64))
    entity: Mapped[str] = mapped_column(String(64))
    details: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class ModelEvaluation(Base):
    __tablename__ = "model_evaluations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    admission_type: Mapped[str] = mapped_column(String(20))
    model_version: Mapped[str] = mapped_column(String(32))
    predicted_probability: Mapped[float] = mapped_column(Float)
    actual_allotted: Mapped[bool] = mapped_column(Boolean)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class DataImport(Base):
    __tablename__ = "data_imports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    dataset: Mapped[str] = mapped_column(String(64))
    filename: Mapped[str] = mapped_column(String(256))
    row_count: Mapped[int] = mapped_column(Integer)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=True)
    imported_by: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
