import boto3
from botocore.exceptions import ClientError, NoCredentialsError

from config import settings


def get_polly_client():
    return boto3.client(
        "polly",
        region_name=settings.aws_region,
        aws_access_key_id=settings.aws_access_key_id,
        aws_secret_access_key=settings.aws_secret_access_key,
    )


async def stream_polly_audio(text: str, websocket) -> bool:
    """Convert text to speech using AWS Polly and send a single MP3 frame."""
    if not settings.aws_access_key_id or not settings.aws_secret_access_key:
        print("[Polly] Missing AWS credentials - skipping TTS")
        return False

    if not text.strip():
        return False

    try:
        polly = get_polly_client()
        response = polly.synthesize_speech(
            Text=text,
            OutputFormat="mp3",
            VoiceId=settings.polly_voice_id,
            Engine=settings.polly_engine,
        )
        audio_stream = response.get("AudioStream")
        if audio_stream:
            audio_bytes = audio_stream.read()
            audio_stream.close()
            if not audio_bytes:
                print("[Polly] Empty audio stream received")
                return False
            await websocket.send_bytes(audio_bytes)
            return True
        print("[Polly] No AudioStream returned by synthesize_speech")
        return False
    except NoCredentialsError:
        print("[Polly] AWS credentials not found")
        return False
    except ClientError as e:
        print(f"[Polly] AWS error: {e.response['Error']['Message']}")
        return False
    except Exception as e:
        print(f"[Polly] Unexpected error: {e}")
        return False
