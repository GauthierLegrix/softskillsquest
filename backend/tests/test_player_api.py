"""
Backend API tests for Player endpoints.
Tests: GET /api/player with JWT authentication
Note: Player is now auto-created on registration, so POST /api/player/create only works for legacy users.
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


class TestPlayerAutoCreation:
    """Test that player profile is auto-created on registration"""
    
    def test_player_auto_created_on_registration(self, api_client, unique_test_user):
        """Test that player profile is automatically created when user registers"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Player should already exist
        get_response = api_client.get(f"{BASE_URL}/api/player")
        assert get_response.status_code == 200, f"Expected 200, got {get_response.status_code}: {get_response.text}"
        
        player = get_response.json()
        assert player["avatar_name"] == unique_test_user["username"]
        assert player["level"] == 1
        assert player["xp"] == 0
    
    def test_auto_created_player_has_correct_stats(self, api_client, unique_test_user):
        """Test that auto-created player has correct initial stats"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Get player
        get_response = api_client.get(f"{BASE_URL}/api/player")
        assert get_response.status_code == 200
        
        player = get_response.json()
        stats = player["stats"]
        
        # All stats should start at 5
        expected_stats = ["communication", "leadership", "resilience", "influence", 
                         "organisation", "relationnel", "analyse", "adaptabilite"]
        
        for stat in expected_stats:
            assert stat in stats, f"Missing stat: {stat}"
            assert stats[stat] == 5, f"Expected stat {stat} to be 5, got {stats[stat]}"
    
    def test_auto_created_player_has_relationships(self, api_client, unique_test_user):
        """Test that auto-created player has relationships with all NPCs"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Get player
        get_response = api_client.get(f"{BASE_URL}/api/player")
        assert get_response.status_code == 200
        
        player = get_response.json()
        assert "relationships" in player
        assert len(player["relationships"]) == 12, f"Expected 12 NPC relationships, got {len(player['relationships'])}"
    
    def test_create_player_fails_for_auto_created_player(self, api_client, unique_test_user):
        """Test that creating a player fails when one already exists (auto-created)"""
        # Register new user (player auto-created)
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Try to create another player
        create_response = api_client.post(
            f"{BASE_URL}/api/player/create",
            json={"avatar_name": "TestAvatar"}
        )
        
        assert create_response.status_code == 400
        assert "existe déjà" in create_response.json().get("detail", "")


class TestPlayerGetEndpoint:
    """Test GET /api/player endpoint"""
    
    def test_get_player_success(self, api_client, unique_test_user):
        """Test successful player retrieval with JWT token"""
        # Register new user (player auto-created)
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Retrieve player
        get_response = api_client.get(f"{BASE_URL}/api/player")
        
        assert get_response.status_code == 200, f"Expected 200, got {get_response.status_code}: {get_response.text}"
        
        player = get_response.json()
        assert player["avatar_name"] == unique_test_user["username"]
        assert "id" in player
        assert "user_id" in player

    def test_get_player_without_auth_fails(self, api_client):
        """Test that getting player without auth returns 403"""
        response = api_client.get(f"{BASE_URL}/api/player")
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"
    
    def test_get_player_has_all_expected_fields(self, api_client, unique_test_user):
        """Test that player response has all expected fields"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Get player
        get_response = api_client.get(f"{BASE_URL}/api/player")
        assert get_response.status_code == 200
        
        player = get_response.json()
        
        # Verify all expected fields exist
        expected_fields = [
            "id", "user_id", "avatar_name", "level", "xp", "xp_to_next_level",
            "global_xp", "promotion_score", "total_npc_messages",
            "stats", "reputation", "stress", "career_level",
            "talents", "inventory", "badges", "current_day", "current_chapter",
            "relationships", "quest_progress"
        ]
        
        for field in expected_fields:
            assert field in player, f"Missing field: {field}"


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
