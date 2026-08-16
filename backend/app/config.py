from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file='.env', env_file_encoding='utf-8', extra='ignore')

    groq_api_key: str = ''
    aws_access_key_id: str = ''
    aws_secret_access_key: str = ''
    aws_region: str = 'us-east-1'
    polly_voice_id: str = 'Ruth'
    polly_engine: str = 'long-form'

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
