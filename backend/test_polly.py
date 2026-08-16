import boto3
import os
from dotenv import load_dotenv

load_dotenv()

polly = boto3.client(
    'polly',
    region_name=os.getenv('AWS_REGION', 'us-east-1'),
    aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
    aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY'),
)

resp = polly.synthesize_speech(
    Text='Hi Akhil, this is a Polly voice test. How are you doing today?',
    OutputFormat='mp3',
    VoiceId='Ruth',
    Engine='long-form',
)

with open('polly_test.mp3', 'wb') as f:
    f.write(resp['AudioStream'].read())

print('Success — saved polly_test.mp3')
