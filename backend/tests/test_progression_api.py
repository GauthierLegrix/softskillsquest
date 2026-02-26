"""
Backend API tests for Progression Mechanics endpoints.
Tests: Challenge complete (+5 points), Challenge fail (-2 points), NPC chat (+1 point per 3 messages)
"""
import pytest
import requests
import os
import uuid
import time

# Try EXPO_PUBLIC_BACKEND_URL first, then REACT_APP_BACKEND_URL, then fallback to localhost
BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', '') or \
           os.environ.get('REACT_APP_BACKEND_URL', '') or \
           'http://localhost:8001'
BASE_URL = BASE_URL.rstrip('/')


class TestChallengeComplete:
    """Test POST /api/challenges/{challenge_id}/complete endpoint - should award +5 promotion points"""
    
    def test_challenge_complete_awards_5_points(self, api_client, unique_test_user):
        """Test that completing a challenge awards +5 promotion points"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Get initial promotion score
        initial_response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert initial_response.status_code == 200
        initial_score = initial_response.json()["promotion_score"]
        
        # Complete a challenge
        complete_response = api_client.post(f"{BASE_URL}/api/challenges/CH001_SPRINT_MANAGER/complete")
        assert complete_response.status_code == 200, f"Expected 200, got {complete_response.status_code}: {complete_response.text}"
        
        result = complete_response.json()
        assert result["promotion_points_gained"] == 5
        assert "Défi réussi" in result["message"]
        
        # Verify promotion score increased by 5
        final_response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert final_response.status_code == 200
        final_score = final_response.json()["promotion_score"]
        
        assert final_score == initial_score + 5, f"Expected {initial_score + 5}, got {final_score}"
    
    def test_challenge_complete_returns_xp_and_stats(self, api_client, unique_test_user):
        """Test that challenge complete returns XP and stats gained"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Complete a challenge
        complete_response = api_client.post(f"{BASE_URL}/api/challenges/CH001_SPRINT_MANAGER/complete")
        assert complete_response.status_code == 200
        
        result = complete_response.json()
        assert "xp_gained" in result
        assert "stats_gained" in result
        assert result["xp_gained"] == 100  # CH001 gives 100 XP
    
    def test_challenge_complete_nonexistent_challenge_fails(self, api_client, unique_test_user):
        """Test that completing a non-existent challenge returns 404"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Try to complete non-existent challenge
        complete_response = api_client.post(f"{BASE_URL}/api/challenges/FAKE_CHALLENGE/complete")
        assert complete_response.status_code == 404
    
    def test_challenge_complete_without_auth_fails(self, api_client):
        """Test that challenge complete without auth returns 403"""
        response = api_client.post(f"{BASE_URL}/api/challenges/CH001_SPRINT_MANAGER/complete")
        assert response.status_code == 403


class TestChallengeFail:
    """Test POST /api/challenges/{challenge_id}/fail endpoint - should deduct 2 promotion points"""
    
    def test_challenge_fail_deducts_2_points(self, api_client, unique_test_user):
        """Test that failing a challenge deducts 2 promotion points"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # First complete a challenge to have some points
        api_client.post(f"{BASE_URL}/api/challenges/CH001_SPRINT_MANAGER/complete")
        
        # Get score after completing
        mid_response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert mid_response.status_code == 200
        mid_score = mid_response.json()["promotion_score"]
        
        # Fail another challenge
        fail_response = api_client.post(f"{BASE_URL}/api/challenges/CH002_NEGOCIATION_PLV/fail")
        assert fail_response.status_code == 200, f"Expected 200, got {fail_response.status_code}: {fail_response.text}"
        
        result = fail_response.json()
        assert result["promotion_points_lost"] == 2
        assert "Défi échoué" in result["message"]
        
        # Verify promotion score decreased by 2
        final_response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert final_response.status_code == 200
        final_score = final_response.json()["promotion_score"]
        
        assert final_score == mid_score - 2, f"Expected {mid_score - 2}, got {final_score}"
    
    def test_challenge_fail_returns_stats_penalty(self, api_client, unique_test_user):
        """Test that challenge fail returns stats penalty"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Fail a challenge
        fail_response = api_client.post(f"{BASE_URL}/api/challenges/CH002_NEGOCIATION_PLV/fail")
        assert fail_response.status_code == 200
        
        result = fail_response.json()
        assert "stats_lost" in result
    
    def test_challenge_fail_nonexistent_challenge_fails(self, api_client, unique_test_user):
        """Test that failing a non-existent challenge returns 404"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Try to fail non-existent challenge
        fail_response = api_client.post(f"{BASE_URL}/api/challenges/FAKE_CHALLENGE/fail")
        assert fail_response.status_code == 404
    
    def test_challenge_fail_without_auth_fails(self, api_client):
        """Test that challenge fail without auth returns 403"""
        response = api_client.post(f"{BASE_URL}/api/challenges/CH001_SPRINT_MANAGER/fail")
        assert response.status_code == 403


class TestNPCChatProgression:
    """Test POST /api/npc/chat endpoint - should award +1 promotion point every 3 messages"""
    
    def test_npc_chat_awards_1_point_every_3_messages(self, api_client, unique_test_user):
        """Test that every 3 NPC messages awards +1 promotion point"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Get initial promotion score
        initial_response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert initial_response.status_code == 200
        initial_data = initial_response.json()
        initial_score = initial_data["promotion_score"]
        
        # Send 3 messages to NPC
        chat_payload = {
            "npc_id": "NPC_MARC_SENIOR",
            "message": "Bonjour!",
            "chat_history": []
        }
        
        # Message 1 - no point
        response1 = api_client.post(f"{BASE_URL}/api/npc/chat", json=chat_payload)
        assert response1.status_code == 200
        assert response1.json().get("promotion_points_awarded", 0) == 0
        
        # Message 2 - no point
        chat_payload["message"] = "Comment vas-tu?"
        response2 = api_client.post(f"{BASE_URL}/api/npc/chat", json=chat_payload)
        assert response2.status_code == 200
        assert response2.json().get("promotion_points_awarded", 0) == 0
        
        # Message 3 - should award 1 point
        chat_payload["message"] = "Parlons du projet."
        response3 = api_client.post(f"{BASE_URL}/api/npc/chat", json=chat_payload)
        assert response3.status_code == 200
        assert response3.json()["promotion_points_awarded"] == 1
        
        # Verify promotion score increased by 1
        final_response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert final_response.status_code == 200
        final_score = final_response.json()["promotion_score"]
        
        assert final_score == initial_score + 1, f"Expected {initial_score + 1}, got {final_score}"
    
    def test_npc_chat_updates_total_messages_count(self, api_client, unique_test_user):
        """Test that NPC chat updates total_npc_messages count"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Get initial total messages
        initial_response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert initial_response.status_code == 200
        initial_messages = initial_response.json()["total_npc_messages"]
        
        # Send 2 messages
        chat_payload = {"npc_id": "NPC_SARAH_MANAGER", "message": "Test", "chat_history": []}
        api_client.post(f"{BASE_URL}/api/npc/chat", json=chat_payload)
        api_client.post(f"{BASE_URL}/api/npc/chat", json=chat_payload)
        
        # Verify count increased
        final_response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert final_response.status_code == 200
        final_messages = final_response.json()["total_npc_messages"]
        
        assert final_messages == initial_messages + 2, f"Expected {initial_messages + 2}, got {final_messages}"
    
    def test_npc_chat_returns_npc_response(self, api_client, unique_test_user):
        """Test that NPC chat returns NPC response"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Send message
        chat_payload = {"npc_id": "NPC_MARC_SENIOR", "message": "Bonjour!", "chat_history": []}
        response = api_client.post(f"{BASE_URL}/api/npc/chat", json=chat_payload)
        
        assert response.status_code == 200
        result = response.json()
        assert "response" in result
        assert len(result["response"]) > 0
        assert result["npc_id"] == "NPC_MARC_SENIOR"
    
    def test_npc_chat_without_auth_fails(self, api_client):
        """Test that NPC chat without auth returns 403"""
        chat_payload = {"npc_id": "NPC_MARC_SENIOR", "message": "Test", "chat_history": []}
        response = api_client.post(f"{BASE_URL}/api/npc/chat", json=chat_payload)
        assert response.status_code == 403


class TestCareerStatusEndpoint:
    """Test GET /api/player/career-status endpoint"""
    
    def test_career_status_returns_promotion_score(self, api_client, unique_test_user):
        """Test that career status returns promotion_score field"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Get career status
        response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert response.status_code == 200
        
        data = response.json()
        assert "promotion_score" in data
        assert isinstance(data["promotion_score"], int)
    
    def test_career_status_returns_total_npc_messages(self, api_client, unique_test_user):
        """Test that career status returns total_npc_messages field"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Get career status
        response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert response.status_code == 200
        
        data = response.json()
        assert "total_npc_messages" in data
        assert isinstance(data["total_npc_messages"], int)
    
    def test_career_status_returns_messages_until_next_point(self, api_client, unique_test_user):
        """Test that career status returns messages_until_next_point field"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Get career status
        response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert response.status_code == 200
        
        data = response.json()
        assert "messages_until_next_point" in data
        assert 1 <= data["messages_until_next_point"] <= 3
    
    def test_career_status_returns_career_titles(self, api_client, unique_test_user):
        """Test that career status returns current and next career titles"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Get career status
        response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert response.status_code == 200
        
        data = response.json()
        assert "current_title" in data
        assert "next_title" in data
        assert "threshold" in data
        assert data["current_title"] == "Collaborateur"  # Default starting title
        assert data["next_title"] == "Chef de projet"
    
    def test_career_status_without_auth_fails(self, api_client):
        """Test that career status without auth returns 403"""
        response = api_client.get(f"{BASE_URL}/api/player/career-status")
        assert response.status_code == 403


class TestPlayerProfileProgression:
    """Test GET /api/player endpoint includes progression fields"""
    
    def test_player_profile_includes_promotion_score(self, api_client, unique_test_user):
        """Test that player profile includes promotion_score field"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Get player profile
        response = api_client.get(f"{BASE_URL}/api/player")
        assert response.status_code == 200
        
        player = response.json()
        assert "promotion_score" in player
        assert isinstance(player["promotion_score"], int)
        assert player["promotion_score"] == 0  # New player starts with 0
    
    def test_player_profile_includes_total_npc_messages(self, api_client, unique_test_user):
        """Test that player profile includes total_npc_messages field"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Get player profile
        response = api_client.get(f"{BASE_URL}/api/player")
        assert response.status_code == 200
        
        player = response.json()
        assert "total_npc_messages" in player
        assert isinstance(player["total_npc_messages"], int)
        assert player["total_npc_messages"] == 0  # New player starts with 0


class TestProgressionIntegration:
    """Integration tests for progression mechanics"""
    
    def test_progression_accumulation(self, api_client, unique_test_user):
        """Test that progression points accumulate correctly across multiple actions"""
        # Register new user
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=unique_test_user)
        assert reg_response.status_code == 200
        token = reg_response.json()["access_token"]
        api_client.headers.update({"Authorization": f"Bearer {token}"})
        
        # Initial score should be 0
        initial = api_client.get(f"{BASE_URL}/api/player/career-status").json()
        assert initial["promotion_score"] == 0
        
        # Complete challenge (+5)
        api_client.post(f"{BASE_URL}/api/challenges/CH001_SPRINT_MANAGER/complete")
        
        # Verify +5
        after_complete = api_client.get(f"{BASE_URL}/api/player/career-status").json()
        assert after_complete["promotion_score"] == 5
        
        # Fail challenge (-2)
        api_client.post(f"{BASE_URL}/api/challenges/CH002_NEGOCIATION_PLV/fail")
        
        # Verify 5 - 2 = 3
        after_fail = api_client.get(f"{BASE_URL}/api/player/career-status").json()
        assert after_fail["promotion_score"] == 3
        
        # Send 3 NPC messages (+1)
        chat_payload = {"npc_id": "NPC_MARC_SENIOR", "message": "Test", "chat_history": []}
        api_client.post(f"{BASE_URL}/api/npc/chat", json=chat_payload)
        api_client.post(f"{BASE_URL}/api/npc/chat", json=chat_payload)
        api_client.post(f"{BASE_URL}/api/npc/chat", json=chat_payload)
        
        # Verify 3 + 1 = 4
        final = api_client.get(f"{BASE_URL}/api/player/career-status").json()
        assert final["promotion_score"] == 4
        assert final["total_npc_messages"] == 3
