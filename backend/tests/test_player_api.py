"""
Backend API tests for Player endpoints.
Tests: POST /api/player/create and GET /api/player with JWT authentication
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


class TestPlayerCreateEndpoint:
    """Test POST /api/player/create endpoint"""
    
    def test_create_player_success(self, authenticated_client, registered_user):
        """Test successful player creation with authentication"""
        avatar_name = f"TEST_Avatar_{uuid.uuid4().hex[:8]}"
        response = authenticated_client.post(
            f"{BASE_URL}/api/player/create",
            json={"avatar_name": avatar_name}
        )
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        player = response.json()
        assert player["avatar_name"] == avatar_name
        assert player["level"] == 1
        assert player["xp"] == 0
        assert "stats" in player
        assert "reputation" in player
        assert "relationships" in player
        
        # Verify relationships initialized for all 12 NPCs
        assert len(player["relationships"]) == 12, f"Expected 12 NPC relationships, got {len(player['relationships'])}"

    def test_create_player_initializes_correct_stats(self, authenticated_client, registered_user):
        """Test that new player has correct initial stats"""
        avatar_name = f"TEST_Avatar_{uuid.uuid4().hex[:8]}"
        response = authenticated_client.post(
            f"{BASE_URL}/api/player/create",
            json={"avatar_name": avatar_name}
        )
        assert response.status_code == 200
        
        player = response.json()
        stats = player["stats"]
        
        # All stats should start at 5
        expected_stats = ["communication", "leadership", "resilience", "influence", 
                         "organisation", "relationnel", "analyse", "adaptabilite"]
        
        for stat in expected_stats:
            assert stat in stats, f"Missing stat: {stat}"
            assert stats[stat] == 5, f"Expected stat {stat} to be 5, got {stats[stat]}"

    def test_create_player_without_auth_fails(self, api_client):
        """Test that creating player without auth returns 403"""
        response = api_client.post(
            f"{BASE_URL}/api/player/create",
            json={"avatar_name": "TestAvatar"}
        )
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"

    def test_create_duplicate_player_fails(self, authenticated_client, registered_user):
        """Test that creating a second player for same user fails"""
        avatar_name = f"TEST_Avatar_{uuid.uuid4().hex[:8]}"
        
        # Create first player
        response1 = authenticated_client.post(
            f"{BASE_URL}/api/player/create",
            json={"avatar_name": avatar_name}
        )
        assert response1.status_code == 200
        
        # Try to create second player
        response2 = authenticated_client.post(
            f"{BASE_URL}/api/player/create",
            json={"avatar_name": "SecondAvatar"}
        )
        
        assert response2.status_code == 400, f"Expected 400, got {response2.status_code}"
        assert "existe déjà" in response2.json().get("detail", "")


class TestPlayerGetEndpoint:
    """Test GET /api/player endpoint"""
    
    def test_get_player_success(self, authenticated_client, registered_user):
        """Test successful player retrieval with JWT token"""
        avatar_name = f"TEST_Avatar_{uuid.uuid4().hex[:8]}"
        
        # First create player
        create_response = authenticated_client.post(
            f"{BASE_URL}/api/player/create",
            json={"avatar_name": avatar_name}
        )
        assert create_response.status_code == 200
        
        # Then retrieve
        get_response = authenticated_client.get(f"{BASE_URL}/api/player")
        
        assert get_response.status_code == 200, f"Expected 200, got {get_response.status_code}: {get_response.text}"
        
        player = get_response.json()
        assert player["avatar_name"] == avatar_name
        assert "id" in player
        assert "user_id" in player

    def test_get_player_without_auth_fails(self, api_client):
        """Test that getting player without auth returns 403"""
        response = api_client.get(f"{BASE_URL}/api/player")
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"

    def test_get_player_no_character_returns_404(self, api_client, unique_test_user):
        """Test that getting player when none exists returns 404"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Try to get player (none created yet)
        response = api_client.get(f"{BASE_URL}/api/player")
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"

    def test_get_player_verifies_data_persistence(self, authenticated_client, registered_user):
        """Test that created player data persists correctly (Create -> GET verification)"""
        avatar_name = f"TEST_Avatar_{uuid.uuid4().hex[:8]}"
        
        # Create player
        create_response = authenticated_client.post(
            f"{BASE_URL}/api/player/create",
            json={"avatar_name": avatar_name}
        )
        assert create_response.status_code == 200
        created_player = create_response.json()
        
        # GET and verify data matches
        get_response = authenticated_client.get(f"{BASE_URL}/api/player")
        assert get_response.status_code == 200
        retrieved_player = get_response.json()
        
        # Verify key fields match
        assert retrieved_player["avatar_name"] == created_player["avatar_name"]
        assert retrieved_player["level"] == created_player["level"]
        assert retrieved_player["xp"] == created_player["xp"]
        assert retrieved_player["stats"] == created_player["stats"]


class TestInvalidTokenHandling:
    """Test JWT token validation"""
    
    def test_invalid_token_rejected(self, api_client):
        """Test that invalid JWT token is rejected"""
        api_client.headers.update({"Authorization": "Bearer invalid_token_here"})
        
        response = api_client.get(f"{BASE_URL}/api/player")
        
        assert response.status_code == 401, f"Expected 401, got {response.status_code}"

    def test_malformed_auth_header_rejected(self, api_client):
        """Test that malformed auth header is rejected"""
        api_client.headers.update({"Authorization": "NotBearer sometoken"})
        
        response = api_client.get(f"{BASE_URL}/api/player")
        
        # Should get 403 (no credentials) or 401 (invalid)
        assert response.status_code in [401, 403], f"Expected 401 or 403, got {response.status_code}"
