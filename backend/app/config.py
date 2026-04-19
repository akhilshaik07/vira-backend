from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file='.env', env_file_encoding='utf-8', extra='ignore')

    groq_api_key: str = ''
    elevenlabs_api_key: str = ''
    elevenlabs_voice_id: str = ''
    elevenlabs_model_id: str = 'eleven_flash_v2_5'

    supabase_url: str = ''
    supabase_service_role_key: str = ''
    supabase_resume_bucket: str = 'resumes'

    app_env: str = 'development'
    app_host: str = '0.0.0.0'
    app_port: int = 8000
    cors_origins: str = 'http://localhost:5173'


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
