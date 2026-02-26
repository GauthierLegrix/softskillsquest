import requests
import json
import os
from pathlib import Path

# Read backend URL from frontend env
def get_backend_url():
    env_path = Path("/app/frontend/.env")
    if env_path.exists():
        with open(env_path, 'r') as f:
            for line in f:
                if line.startswith('EXPO_PUBLIC_BACKEND_URL='):
                    return line.split('=', 1)[1].strip()
    return "https://rpg-office-adventure.preview.emergentagent.com"

BASE_URL = get_backend_url() + "/api"
print(f"Testing backend at: {BASE_URL}")

# Test data from review request
TEST_USER = {
    "email": "testgame@test.com",
    "password": "test123", 
    "username": "GameTester"
}
AVATAR_NAME = "TestHero"
QUEST_ID = "Q001_REUNION_TENDUE"
CHOICE_ID = "C_B_CURIOUS"
CHOICE_EFFECTS = [{"type": "STAT_DELTA", "stat": "COMMUNICATION", "delta": 2}]

# Global token storage
auth_token = None
session = requests.Session()

def test_auth_register():
    """Test user registration"""
    print("\n=== Testing Auth Registration ===")
    
    try:
        response = session.post(f"{BASE_URL}/auth/register", json=TEST_USER)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            global auth_token
            auth_token = data["access_token"]
            session.headers.update({"Authorization": f"Bearer {auth_token}"})
            print(f"✅ Registration successful")
            print(f"User ID: {data['user']['id']}")
            print(f"Username: {data['user']['username']}")
            return True
        elif response.status_code == 400:
            # User might already exist, try login instead
            print("⚠️ User already exists, will try login")
            return test_auth_login()
        else:
            print(f"❌ Registration failed: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Registration error: {str(e)}")
        return False

def test_auth_login():
    """Test user login"""
    print("\n=== Testing Auth Login ===")
    
    try:
        login_data = {"email": TEST_USER["email"], "password": TEST_USER["password"]}
        response = session.post(f"{BASE_URL}/auth/login", json=login_data)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            global auth_token
            auth_token = data["access_token"]
            session.headers.update({"Authorization": f"Bearer {auth_token}"})
            print(f"✅ Login successful")
            print(f"User ID: {data['user']['id']}")
            return True
        else:
            print(f"❌ Login failed: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Login error: {str(e)}")
        return False

def test_auth_me():
    """Test get current user"""
    print("\n=== Testing Auth Me ===")
    
    if not auth_token:
        print("❌ No auth token available")
        return False
        
    try:
        response = session.get(f"{BASE_URL}/auth/me")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ User info retrieved")
            print(f"Email: {data['email']}")
            print(f"Username: {data['username']}")
            return True
        else:
            print(f"❌ Failed to get user info: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Get user error: {str(e)}")
        return False

def test_player_create():
    """Test player creation"""
    print("\n=== Testing Player Creation ===")
    
    if not auth_token:
        print("❌ No auth token available")
        return False
        
    try:
        player_data = {"avatar_name": AVATAR_NAME}
        response = session.post(f"{BASE_URL}/player/create", json=player_data)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Player created successfully")
            print(f"Avatar name: {data['avatar_name']}")
            print(f"Level: {data['level']}")
            print(f"Initial XP: {data['xp']}")
            print(f"Stats: {data['stats']}")
            return True
        elif response.status_code == 400:
            print("⚠️ Player already exists, continuing tests")
            return True
        else:
            print(f"❌ Player creation failed: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Player creation error: {str(e)}")
        return False

def test_player_get():
    """Test get player profile"""
    print("\n=== Testing Get Player Profile ===")
    
    if not auth_token:
        print("❌ No auth token available")
        return False
        
    try:
        response = session.get(f"{BASE_URL}/player")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Player profile retrieved")
            print(f"Avatar: {data['avatar_name']}")
            print(f"Level: {data['level']} (XP: {data['xp']}/{data['xp_to_next_level']})")
            print(f"Communication: {data['stats']['communication']}")
            print(f"Leadership: {data['stats']['leadership']}")
            print(f"Relationships count: {len(data['relationships'])}")
            return True
        else:
            print(f"❌ Failed to get player: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Get player error: {str(e)}")
        return False

def test_player_stats_update():
    """Test updating player stats"""
    print("\n=== Testing Player Stats Update ===")
    
    if not auth_token:
        print("❌ No auth token available")
        return False
        
    try:
        stats_update = {"communication": 2, "leadership": 1}
        response = session.put(f"{BASE_URL}/player/stats", json=stats_update)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Player stats updated")
            print(f"New stats: {data['stats']}")
            return True
        else:
            print(f"❌ Stats update failed: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Stats update error: {str(e)}")
        return False

def test_npcs_list():
    """Test get all NPCs"""
    print("\n=== Testing Get All NPCs ===")
    
    try:
        response = session.get(f"{BASE_URL}/npcs")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ NPCs retrieved")
            print(f"Total NPCs: {len(data)}")
            print(f"First NPC: {data[0]['name']} ({data[0]['role']})")
            return True
        else:
            print(f"❌ Failed to get NPCs: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Get NPCs error: {str(e)}")
        return False

def test_npc_specific():
    """Test get specific NPC"""
    print("\n=== Testing Get Specific NPC ===")
    
    try:
        npc_id = "NPC_MARC_SENIOR"
        response = session.get(f"{BASE_URL}/npcs/{npc_id}")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ NPC retrieved")
            print(f"Name: {data['name']}")
            print(f"Role: {data['role']}")
            print(f"Personality: {data['personality_tags']}")
            return True
        else:
            print(f"❌ Failed to get NPC: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Get NPC error: {str(e)}")
        return False

def test_quests_available():
    """Test get available quests"""
    print("\n=== Testing Get Available Quests ===")
    
    if not auth_token:
        print("❌ No auth token available")
        return False
        
    try:
        response = session.get(f"{BASE_URL}/quests")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Available quests retrieved")
            print(f"Quest count: {len(data)}")
            if data:
                print(f"First quest: {data[0]['title']} (ID: {data[0]['quest_id']})")
            return True
        else:
            print(f"❌ Failed to get quests: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Get quests error: {str(e)}")
        return False

def test_quest_details():
    """Test get quest details"""
    print("\n=== Testing Get Quest Details ===")
    
    try:
        response = session.get(f"{BASE_URL}/quests/{QUEST_ID}")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Quest details retrieved")
            print(f"Title: {data['title']}")
            print(f"Summary: {data['summary']}")
            print(f"Chapter: {data['chapter']}")
            print(f"Objectives count: {len(data['objectives'])}")
            return True
        else:
            print(f"❌ Failed to get quest details: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Get quest details error: {str(e)}")
        return False

def test_quest_start():
    """Test start quest"""
    print("\n=== Testing Start Quest ===")
    
    if not auth_token:
        print("❌ No auth token available")
        return False
        
    try:
        response = session.post(f"{BASE_URL}/quests/{QUEST_ID}/start")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Quest started")
            print(f"Message: {data['message']}")
            print(f"Current state: {data['progress']['current_state']}")
            print(f"Status: {data['progress']['status']}")
            return True
        else:
            print(f"❌ Failed to start quest: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Start quest error: {str(e)}")
        return False

def test_quest_choice():
    """Test apply choice with effects"""
    print("\n=== Testing Quest Choice Application ===")
    
    if not auth_token:
        print("❌ No auth token available")
        return False
        
    try:
        choice_data = {
            "quest_id": QUEST_ID,
            "choice_id": CHOICE_ID,
            "effects": CHOICE_EFFECTS
        }
        response = session.post(f"{BASE_URL}/quests/{QUEST_ID}/choice", json=choice_data)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Choice applied")
            print(f"Message: {data['message']}")
            print(f"Updated stats: {data['stats']}")
            print(f"Communication stat: {data['stats']['communication']}")
            return True
        else:
            print(f"❌ Failed to apply choice: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Apply choice error: {str(e)}")
        return False

def test_quest_complete():
    """Test complete quest"""
    print("\n=== Testing Quest Completion ===")
    
    if not auth_token:
        print("❌ No auth token available")
        return False
        
    try:
        response = session.post(f"{BASE_URL}/quests/{QUEST_ID}/complete")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Quest completed")
            print(f"Message: {data['message']}")
            print(f"XP gained: {data['xp_gained']}")
            print(f"New level: {data['level']}")
            print(f"Level up: {data['level_up']}")
            print(f"Items received: {len(data['items_received'])}")
            print(f"Badges received: {len(data['badges_received'])}")
            if data['items_received']:
                print(f"First item: {data['items_received'][0]['name']}")
            if data['badges_received']:
                print(f"First badge: {data['badges_received'][0]['name']}")
            return True
        else:
            print(f"❌ Failed to complete quest: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Complete quest error: {str(e)}")
        return False

def test_save_game():
    """Test save game"""
    print("\n=== Testing Save Game ===")
    
    if not auth_token:
        print("❌ No auth token available")
        return False
        
    try:
        response = session.post(f"{BASE_URL}/save")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Game saved")
            print(f"Message: {data['message']}")
            print(f"Saved at: {data['saved_at']}")
            return True
        else:
            print(f"❌ Failed to save game: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Save game error: {str(e)}")
        return False

def test_load_game():
    """Test load game"""
    print("\n=== Testing Load Game ===")
    
    if not auth_token:
        print("❌ No auth token available")
        return False
        
    try:
        response = session.get(f"{BASE_URL}/save")
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Game loaded")
            print(f"Save ID: {data['id']}")
            print(f"Saved at: {data['saved_at']}")
            profile = data['player_profile']
            print(f"Player level: {profile['level']}")
            print(f"Player XP: {profile['xp']}")
            print(f"Quest progress: {len(profile['quest_progress'])}")
            return True
        else:
            print(f"❌ Failed to load game: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Load game error: {str(e)}")
        return False

def run_full_test():
    """Run the complete test suite as per review request"""
    print("🚀 Starting Soft Skills Quest RPG Backend API Tests")
    print("=" * 60)
    
    results = {}
    
    # Auth tests
    results['register'] = test_auth_register()
    results['auth_me'] = test_auth_me()
    
    # Player tests  
    results['player_create'] = test_player_create()
    results['player_get'] = test_player_get()
    results['player_stats'] = test_player_stats_update()
    
    # NPC tests
    results['npcs_list'] = test_npcs_list()
    results['npc_specific'] = test_npc_specific()
    
    # Quest tests (main flow)
    results['quests_available'] = test_quests_available()
    results['quest_details'] = test_quest_details()
    results['quest_start'] = test_quest_start()
    results['quest_choice'] = test_quest_choice()
    results['quest_complete'] = test_quest_complete()
    
    # Save/Load tests
    results['save_game'] = test_save_game()
    results['load_game'] = test_load_game()
    
    # Summary
    print("\n" + "=" * 60)
    print("🏁 TEST RESULTS SUMMARY")
    print("=" * 60)
    
    passed = 0
    failed = 0
    
    for test_name, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{test_name.replace('_', ' ').title()}: {status}")
        if result:
            passed += 1
        else:
            failed += 1
    
    print("-" * 60)
    print(f"Total: {len(results)} | Passed: {passed} | Failed: {failed}")
    
    if failed == 0:
        print("🎉 ALL TESTS PASSED!")
    else:
        print(f"⚠️ {failed} test(s) failed")
    
    return failed == 0

if __name__ == "__main__":
    success = run_full_test()
    exit(0 if success else 1)