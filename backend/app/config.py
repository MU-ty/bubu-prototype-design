from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg2://bubu:bubu123@127.0.0.1:5432/bubu_db"
    jwt_secret: str = "change-me-in-production-bubu-jwt-secret"
    jwt_expire_minutes: int = 10080
    storage_dir: str = "storage"
    cors_origins: str = "http://127.0.0.1:5173,http://127.0.0.1:5174,http://127.0.0.1:8766"

    # AI grading (Gemini). Empty api key => fall back to mock grader.
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash"
    gemini_thinking_level: str = "high"
    gemini_media_resolution: str = "media_resolution_high"
    gemini_base_url: str = "https://generativelanguage.googleapis.com/v1beta"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def ai_grading_enabled(self) -> bool:
        return bool(self.gemini_api_key.strip())


settings = Settings()
