"""
Backend API tests for authentication endpoints.
Tests: POST /api/auth/register and POST /api/auth/login
"""
import pytest
import requests
import os
import uuid

# Try EXPO_PUBLIC_BACKEND_URL first, then REACT_APP_BACKEND_URL, then fallback to localhost
BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', '') or \
           os.environ.get('REACT_APP_BACKEND_URL', '') or \
           'http://localhost:8001'
BASE_URL = BASE_URL.rstrip('/')


class TestAuthRegister:
    """Test POST /api/auth/register endpoint"""
    
    def test_register_new_user_success(self, api_client, unique_test_user):
        """Test successful user registration"""
        response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "access_token" in data, "Response should contain access_token"
        assert "user" in data, "Response should contain user"
        assert data["user"]["email"] == unique_test_user["email"]
        assert data["user"]["username"] == unique_test_user["username"]
        assert "id" in data["user"]
        assert "created_at" in data["user"]
        assert data["token_type"] == "bearer"

    def test_register_duplicate_email_fails(self, api_client, unique_test_user):
        """Test registration with existing email fails"""
        # Register first user
        response1 = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert response1.status_code == 200
        
        # Try to register with same email
        duplicate_user = unique_test_user.copy()
        duplicate_user["username"] = f"TEST_different_{uuid.uuid4().hex[:8]}"
        response2 = api_client.post(f"{BASE_URL}/api/auth/register", json=duplicate_user)
        
        assert response2.status_code == 400, f"Expected 400, got {response2.status_code}"
        assert "email" in response2.json().get("detail", "").lower()

    def test_register_duplicate_username_fails(self, api_client, unique_test_user):
        """Test registration with existing username fails"""
        # Register first user
        response1 = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert response1.status_code == 200
        
        # Try to register with same username but different email
        duplicate_user = unique_test_user.copy()
        duplicate_user["email"] = f"TEST_different_{uuid.uuid4().hex[:8]}@example.com"
        response2 = api_client.post(f"{BASE_URL}/api/auth/register", json=duplicate_user)
        
        assert response2.status_code == 400, f"Expected 400, got {response2.status_code}"
        assert "nom d'utilisateur" in response2.json().get("detail", "").lower()


class TestAuthLogin:
    """Test POST /api/auth/login endpoint"""
    
    def test_login_success(self, api_client, unique_test_user):
        """Test successful login"""
        # First register
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        
        # Then login
        login_data = {
            "email": unique_test_user["email"],
            "password": unique_test_user["password"]
        }
        response = api_client.post(f"{BASE_URL}/api/auth/login", json=login_data)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "access_token" in data
        assert "user" in data
        assert data["user"]["email"] == unique_test_user["email"]
        assert data["token_type"] == "bearer"

    def test_login_wrong_password_fails(self, api_client, unique_test_user):
        """Test login with wrong password fails"""
        # First register
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        
        # Try login with wrong password
        login_data = {
            "email": unique_test_user["email"],
            "password": "wrongpassword123"
        }
        response = api_client.post(f"{BASE_URL}/api/auth/login", json=login_data)
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"

    def test_login_nonexistent_user_fails(self, api_client):
        """Test login with non-existent email fails"""
        login_data = {
            "email": f"nonexistent_{uuid.uuid4().hex}@example.com",
            "password": "anypassword"
        }
        response = api_client.post(f"{BASE_URL}/api/auth/login", json=login_data)
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"
