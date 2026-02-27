"""
Backend API tests for Quest 3 (Q003_CONFLIT_EQUIPE) interactive objectives.
Tests: Objective structure, types, parameters, icons, and trigger_countdown.
"""
import pytest
import requests
import os

# Try EXPO_PUBLIC_BACKEND_URL first, then REACT_APP_BACKEND_URL, then fallback to localhost
BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', '') or \
           os.environ.get('REACT_APP_BACKEND_URL', '') or \
           'http://localhost:8001'
BASE_URL = BASE_URL.rstrip('/')


class TestQuest3Structure:
    """Test Quest 3 interactive objectives structure"""
    
    def test_quest3_has_exactly_4_objectives(self, api_client):
        """Test that Quest 3 has exactly 4 objectives"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        quest = response.json()
        objectives = quest.get("objectives", [])
        
        assert len(objectives) == 4, f"Expected 4 objectives, got {len(objectives)}"
    
    def test_quest3_objective_types(self, api_client):
        """Test that Quest 3 has correct objective types in order"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        objectives = quest.get("objectives", [])
        
        expected_types = ["CHAT_WITH_NPC", "GO_TO_MARKER", "DIALOGUE_CHOICE", "LEAVE_ZONE"]
        actual_types = [obj.get("type") for obj in objectives]
        
        assert actual_types == expected_types, f"Expected types {expected_types}, got {actual_types}"
    
    def test_quest3_objective_ids(self, api_client):
        """Test that Quest 3 objectives have correct IDs"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        objectives = quest.get("objectives", [])
        
        expected_ids = ["OBJ_1", "OBJ_2", "OBJ_3", "OBJ_4"]
        actual_ids = [obj.get("id") for obj in objectives]
        
        assert actual_ids == expected_ids, f"Expected IDs {expected_ids}, got {actual_ids}"


class TestQuest3Objective1ChatWithNPC:
    """Test Quest 3 Objective 1: CHAT_WITH_NPC (Discuter avec Emma)"""
    
    def test_obj1_type_is_chat_with_npc(self, api_client):
        """Test that Objective 1 type is CHAT_WITH_NPC"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj1 = quest.get("objectives", [])[0]
        
        assert obj1.get("type") == "CHAT_WITH_NPC", f"Expected type CHAT_WITH_NPC, got {obj1.get('type')}"
    
    def test_obj1_target_npc_is_emma(self, api_client):
        """Test that Objective 1 target_npc is NPC_EMMA_BIENETRE"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj1 = quest.get("objectives", [])[0]
        
        assert obj1.get("target_npc") == "NPC_EMMA_BIENETRE", f"Expected target_npc NPC_EMMA_BIENETRE, got {obj1.get('target_npc')}"
    
    def test_obj1_min_messages_is_3(self, api_client):
        """Test that Objective 1 requires minimum 3 messages"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj1 = quest.get("objectives", [])[0]
        
        assert obj1.get("min_messages") == 3, f"Expected min_messages 3, got {obj1.get('min_messages')}"
    
    def test_obj1_has_button_label(self, api_client):
        """Test that Objective 1 has button_label 'Discuter'"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj1 = quest.get("objectives", [])[0]
        
        assert obj1.get("button_label") == "Discuter", f"Expected button_label 'Discuter', got {obj1.get('button_label')}"


class TestQuest3Objective2GoToMarker:
    """Test Quest 3 Objective 2: GO_TO_MARKER (Machine a cafe)"""
    
    def test_obj2_type_is_go_to_marker(self, api_client):
        """Test that Objective 2 type is GO_TO_MARKER"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj2 = quest.get("objectives", [])[1]
        
        assert obj2.get("type") == "GO_TO_MARKER", f"Expected type GO_TO_MARKER, got {obj2.get('type')}"
    
    def test_obj2_marker_icon_is_cafe(self, api_client):
        """Test that Objective 2 marker icon is 'cafe'"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj2 = quest.get("objectives", [])[1]
        marker = obj2.get("marker", {})
        
        assert marker.get("icon") == "cafe", f"Expected marker icon 'cafe', got {marker.get('icon')}"
    
    def test_obj2_marker_has_coordinates(self, api_client):
        """Test that Objective 2 marker has x and y coordinates"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj2 = quest.get("objectives", [])[1]
        marker = obj2.get("marker", {})
        
        assert "x" in marker, "Marker should have x coordinate"
        assert "y" in marker, "Marker should have y coordinate"
        assert isinstance(marker.get("x"), (int, float)), "Marker x should be a number"
        assert isinstance(marker.get("y"), (int, float)), "Marker y should be a number"
    
    def test_obj2_trigger_countdown_is_5(self, api_client):
        """Test that Objective 2 trigger_countdown is 5 seconds"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj2 = quest.get("objectives", [])[1]
        
        assert obj2.get("trigger_countdown") == 5, f"Expected trigger_countdown 5, got {obj2.get('trigger_countdown')}"
    
    def test_obj2_marker_label(self, api_client):
        """Test that Objective 2 marker label contains 'cafe'"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj2 = quest.get("objectives", [])[1]
        marker = obj2.get("marker", {})
        
        label = marker.get("label", "")
        # Check for 'cafe' or 'café' (with accent)
        assert "caf" in label.lower(), f"Expected marker label to contain 'cafe', got '{label}'"


class TestQuest3Objective3DialogueChoice:
    """Test Quest 3 Objective 3: DIALOGUE_CHOICE with Lucas (auto_trigger)"""
    
    def test_obj3_type_is_dialogue_choice(self, api_client):
        """Test that Objective 3 type is DIALOGUE_CHOICE"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj3 = quest.get("objectives", [])[2]
        
        assert obj3.get("type") == "DIALOGUE_CHOICE", f"Expected type DIALOGUE_CHOICE, got {obj3.get('type')}"
    
    def test_obj3_target_npc_is_lucas(self, api_client):
        """Test that Objective 3 target_npc is NPC_LUCAS_DISCRET"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj3 = quest.get("objectives", [])[2]
        
        assert obj3.get("target_npc") == "NPC_LUCAS_DISCRET", f"Expected target_npc NPC_LUCAS_DISCRET, got {obj3.get('target_npc')}"
    
    def test_obj3_auto_trigger_is_true(self, api_client):
        """Test that Objective 3 auto_trigger is True"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj3 = quest.get("objectives", [])[2]
        
        assert obj3.get("auto_trigger") is True, f"Expected auto_trigger True, got {obj3.get('auto_trigger')}"


class TestQuest3Objective4LeaveZone:
    """Test Quest 3 Objective 4: LEAVE_ZONE (salle de repos)"""
    
    def test_obj4_type_is_leave_zone(self, api_client):
        """Test that Objective 4 type is LEAVE_ZONE"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj4 = quest.get("objectives", [])[3]
        
        assert obj4.get("type") == "LEAVE_ZONE", f"Expected type LEAVE_ZONE, got {obj4.get('type')}"
    
    def test_obj4_zone_id_is_salle_repos(self, api_client):
        """Test that Objective 4 zone_id is 'salle_repos'"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        obj4 = quest.get("objectives", [])[3]
        
        assert obj4.get("zone_id") == "salle_repos", f"Expected zone_id 'salle_repos', got {obj4.get('zone_id')}"


class TestQuest3Availability:
    """Test Quest 3 availability requirements"""
    
    def test_quest3_requires_quest2_completed(self, api_client):
        """Test that Quest 3 requires Q002_DEADLINE_IMPOSSIBLE to be completed"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        availability = quest.get("availability", {})
        required_quests = availability.get("requires_quests_completed", [])
        
        assert "Q002_DEADLINE_IMPOSSIBLE" in required_quests, f"Expected Q002_DEADLINE_IMPOSSIBLE in required quests, got {required_quests}"
    
    def test_quest3_requires_level_2(self, api_client):
        """Test that Quest 3 requires player level 2"""
        response = api_client.get(f"{BASE_URL}/api/quests/Q003_CONFLIT_EQUIPE")
        assert response.status_code == 200
        
        quest = response.json()
        availability = quest.get("availability", {})
        
        assert availability.get("requires_player_level_min") == 2, f"Expected level 2, got {availability.get('requires_player_level_min')}"
