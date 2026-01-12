from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    openai_api_key: str = ""
    mock_mode: bool = False
    upload_dir: str = "uploads"
    chroma_dir: str = "chroma_data"
    data_file: str = "data.json"

    # Model settings
    embedding_model: str = "text-embedding-3-small"
    chat_model: str = "gpt-4o"

    # Chunk settings
    chunk_size: int = 2000
    chunk_overlap: int = 200


settings = Settings()
