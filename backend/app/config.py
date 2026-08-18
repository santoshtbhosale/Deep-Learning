from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "CAP AI"
    academic_year: str = "2026-27"
    environment: Literal["development", "test", "production"] = "development"
    secret_key: str = "change-me-in-production-use-long-random-string"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 14

    database_url: str = "sqlite:///./capai.db"

    # OTP
    otp_test_mode: bool = True
    otp_test_code: str = "123456"
    otp_ttl_seconds: int = 300
    otp_rate_limit_per_hour: int = 5
    sms_provider: str = "none"  # none | twilio | msg91
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_from_number: str = ""

    # Payments
    razorpay_key_id: str = ""
    razorpay_key_secret: str = ""
    payment_test_mode: bool = True
    premium_price_paise: int = 29900
    premium_launch_offer_paise: int | None = None
    premium_currency: str = "INR"
    premium_plan_name: str = "Admission Season Pass"
    premium_season_label: str = "2026–27 Admission Season"

    # Admin bootstrap
    admin_mobile: str = "9999999999"
    admin_name: str = "CAP AI Admin"

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    data_is_demo: bool = True

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def otp_test_enabled(self) -> bool:
        return self.otp_test_mode and not self.is_production

    @property
    def payment_test_enabled(self) -> bool:
        if self.is_production:
            return False
        return self.payment_test_mode or not (self.razorpay_key_id and self.razorpay_key_secret)

    @property
    def effective_premium_price_paise(self) -> int:
        if self.premium_launch_offer_paise is not None:
            return self.premium_launch_offer_paise
        return self.premium_price_paise


@lru_cache
def get_settings() -> Settings:
    return Settings()
