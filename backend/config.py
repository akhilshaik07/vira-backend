from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    groq_api_key: str
    elevenlabs_api_key: str
    elevenlabs_voice_id: str
    supabase_url: str
    supabase_anon_key: str
    supabase_service_role_key: str
    allowed_origins: str = "http://localhost:5173"

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
