"""
Backend API tests for NPC endpoints.
Tests: GET /api/npcs returns 12 NPCs
"""
import pytest
import requests
import os

# Try EXPO_PUBLIC_BACKEND_URL first, then REACT_APP_BACKEND_URL, then fallback to localhost
BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', '') or \
           os.environ.get('REACT_APP_BACKEND_URL', '') or \
           'http://localhost:8001'
BASE_URL = BASE_URL.rstrip('/')


class TestNPCsEndpoint:
    """Test GET /api/npcs endpoint"""
    
    def test_get_all_npcs_returns_12(self, api_client):
        """Test that GET /api/npcs returns exactly 12 NPCs"""
        response = api_client.get(f"{BASE_URL}/api/npcs")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        npcs = response.json()
        assert isinstance(npcs, list), "Response should be a list"
        assert len(npcs) == 12, f"Expected 12 NPCs, got {len(npcs)}"

    def test_npcs_have_required_fields(self, api_client):
        """Test that each NPC has required fields"""
        response = api_client.get(f"{BASE_URL}/api/npcs")
        assert response.status_code == 200
        
        npcs = response.json()
        required_fields = ["npc_id", "name", "role", "location", "personality_tags", "avatar_color"]
        
        for npc in npcs:
            for field in required_fields:
                assert field in npc, f"NPC {npc.get('npc_id', 'unknown')} missing field: {field}"

    def test_npcs_have_valid_french_utf8(self, api_client):
        """Test that NPC data contains valid French UTF-8 text with accents"""
        response = api_client.get(f"{BASE_URL}/api/npcs")
        assert response.status_code == 200
        
        npcs = response.json()
        
        # Check for French accented characters in various fields
        french_chars_found = False
        french_text_samples = []
        
        for npc in npcs:
            # Check role field for French characters
            role = npc.get("role", "")
            location = npc.get("location", "")
            personality_tags = npc.get("personality_tags", [])
            
            # Collect text to check
            all_text = role + " " + location + " " + " ".join(personality_tags)
            french_text_samples.append(all_text)
            
            # Look for common French accented characters
            if any(char in all_text for char in ['é', 'è', 'ê', 'ë', 'à', 'â', 'ù', 'û', 'ô', 'î', 'ï', 'ç']):
                french_chars_found = True
        
        assert french_chars_found, f"Expected French accented characters in NPC data. Sample text: {french_text_samples[:3]}"

    def test_npcs_include_expected_characters(self, api_client):
        """Test that known NPC IDs are present"""
        response = api_client.get(f"{BASE_URL}/api/npcs")
        assert response.status_code == 200
        
        npcs = response.json()
        npc_ids = [npc["npc_id"] for npc in npcs]
        
        expected_ids = [
            "NPC_MARC_SENIOR",
            "NPC_SARAH_MANAGER",
            "NPC_JULIEN_JUNIOR",
            "NPC_THOMAS_CEO",
            "NPC_EMMA_BIENETRE"
        ]
        
        for expected_id in expected_ids:
            assert expected_id in npc_ids, f"Expected NPC {expected_id} not found"


class TestSingleNPCEndpoint:
    """Test GET /api/npcs/{npc_id} endpoint"""
    
    def test_get_single_npc_success(self, api_client):
        """Test getting a single NPC by ID"""
        response = api_client.get(f"{BASE_URL}/api/npcs/NPC_MARC_SENIOR")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        
        npc = response.json()
        assert npc["npc_id"] == "NPC_MARC_SENIOR"
        assert npc["name"] == "Marc Delcourt"

    def test_get_nonexistent_npc_returns_404(self, api_client):
        """Test getting non-existent NPC returns 404"""
        response = api_client.get(f"{BASE_URL}/api/npcs/NPC_NONEXISTENT")
        
        assert response.status_code == 404, f"Expected 404, got {response.status_code}"
