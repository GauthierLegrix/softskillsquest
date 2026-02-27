"""
Backend API tests for Quest endpoints.
Tests: GET /api/quests returns 3 quests with correct French UTF-8 text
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


class TestQuestsEndpoint:
    """Test GET /api/quests endpoint"""
    
    def test_get_quests_returns_5_quests(self, authenticated_client, registered_user):
        """Test that GET /api/quests returns exactly 5 quests"""
        response = authenticated_client.get(f"{BASE_URL}/api/quests")
        
        # First need to create a player for this user
        player_response = authenticated_client.post(
            f"{BASE_URL}/api/player/create",
            json={"avatar_name": f"TEST_Avatar_{uuid.uuid4().hex[:6]}"}
        )
        
        # Now get quests
        response = authenticated_client.get(f"{BASE_URL}/api/quests")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        quests = response.json()
        assert isinstance(quests, list), "Response should be a list"
        assert len(quests) == 5, f"Expected 5 quests, got {len(quests)}"

    def test_quests_have_french_utf8_text(self, authenticated_client, registered_user):
        """Test that quests contain valid French UTF-8 text with accents"""
        # First create a player
        authenticated_client.post(
            f"{BASE_URL}/api/player/create",
            json={"avatar_name": f"TEST_Avatar_{uuid.uuid4().hex[:6]}"}
        )
        
        response = authenticated_client.get(f"{BASE_URL}/api/quests")
        assert response.status_code == 200
        
        quests = response.json()
        
        # Check for French accented characters
        french_chars_found = False
        quest_titles = []
        
        for quest in quests:
            title = quest.get("title", "")
            summary = quest.get("summary", "")
            quest_titles.append(title)
            
            # Look for common French accented characters
            if any(char in (title + summary) for char in ['é', 'è', 'ê', 'à', 'â', 'ù', 'û', 'ô', 'î', 'ç']):
                french_chars_found = True
        
        assert french_chars_found, f"Expected French accented characters in quest data. Titles: {quest_titles}"

    def test_quests_have_required_fields(self, authenticated_client, registered_user):
        """Test that each quest has required fields"""
        # First create a player
        authenticated_client.post(
            f"{BASE_URL}/api/player/create",
            json={"avatar_name": f"TEST_Avatar_{uuid.uuid4().hex[:6]}"}
        )
        
        response = authenticated_client.get(f"{BASE_URL}/api/quests")
        assert response.status_code == 200
        
        quests = response.json()
        required_fields = ["quest_id", "title", "summary", "chapter", "objectives", "state_machine"]
        
        for quest in quests:
            for field in required_fields:
                assert field in quest, f"Quest {quest.get('quest_id', 'unknown')} missing field: {field}"

    def test_quests_include_expected_ids(self, authenticated_client, registered_user):
        """Test that expected quest IDs are present"""
        # First create a player
        authenticated_client.post(
            f"{BASE_URL}/api/player/create",
            json={"avatar_name": f"TEST_Avatar_{uuid.uuid4().hex[:6]}"}
        )
        
        response = authenticated_client.get(f"{BASE_URL}/api/quests")
        assert response.status_code == 200
        
        quests = response.json()
        quest_ids = [q["quest_id"] for q in quests]
        
        expected_ids = ["Q001_REUNION_TENDUE", "Q002_DEADLINE_IMPOSSIBLE", "Q003_CONFLIT_EQUIPE", "Q004_CLIENT_FURIEUX", "Q005_PRIORITES_CONFLICTUELLES"]
        
        for expected_id in expected_ids:
            assert expected_id in quest_ids, f"Expected quest {expected_id} not found. Found: {quest_ids}"

    def test_get_quests_without_auth_fails(self, api_client):
        """Test that GET /api/quests without auth returns 403"""
        response = api_client.get(f"{BASE_URL}/api/quests")
        
        assert response.status_code == 403, f"Expected 403, got {response.status_code}"


class TestSingleQuestEndpoint:
    """Test GET /api/quests/{quest_id} endpoint"""
    
    def test_get_single_quest_success(self, api_client):
        """Test getting a single quest by ID (no auth required)"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q001_REUNION_TENDUE")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        quest = response.json()
        assert quest["quest_id"] == "Q001_REUNION_TENDUE"
        assert quest["title"] == "La réunion tendue"
        # Verify French UTF-8 accents in title
        assert "é" in quest["title"], "Quest title should contain French accent é"

    def test_get_nonexistent_quest_returns_404(self, api_client):
        """Test getting non-existent quest returns 404"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q999_NONEXISTENT")
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"

    def test_quest_dialogue_has_french_text(self, api_client):
        """Test that quest dialogue contains proper French UTF-8 text"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q001_REUNION_TENDUE")
        assert response.status_code == 200
        
        quest = response.json()
        states = quest.get("state_machine", {}).get("states", [])
        
        # Find dialogue scene
        french_text_found = False
        for state in states:
            if state.get("type") == "DIALOGUE_SCENE":
                dialogue = state.get("dialogue", [])
                for entry in dialogue:
                    text = entry.get("text", "")
                    # Check for French characters
                    if any(char in text for char in ['é', 'è', 'ê', 'à', 'ô', 'î', 'ç']):
                        french_text_found = True
                        break
            if french_text_found:
                break
        
        assert french_text_found, "Quest dialogue should contain French accented characters"
