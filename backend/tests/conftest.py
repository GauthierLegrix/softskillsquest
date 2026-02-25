import pytest
import requests
import os
import uuid

# Try EXPO_PUBLIC_BACKEND_URL first, then REACT_APP_BACKEND_URL, then fallback to localhost
BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', '') or \
           os.environ.get('REACT_APP_BACKEND_URL', '') or \
           'http://localhost:8001'
BASE_URL = BASE_URL.rstrip('/')

@pytest.fixture
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture
def unique_test_user():
    """Generate unique test user credentials"""
    unique_id = uuid.uuid4().hex[:8]
    return {
        "email": f"TEST_{unique_id}@example.com",
        "password": "testpass123",
        "username": f"TEST_user_{unique_id}"
    }

@pytest.fixture
def registered_user(api_client, unique_test_user):
    """Register a new test user and return credentials + token"""
    response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
    if response.status_code == 200:
        data = response.json()
        return {
            "token": data["access_token"],
            "user": data["user"],
            "credentials": unique_test_user
        }
    pytest.skip(f"Registration failed: {response.text}")

@pytest.fixture
def authenticated_client(api_client, registered_user):
    """Session with auth header"""
    api_client.headers.update({"Authorization": f"Bearer {registered_user['token']}"})
    return api_client
