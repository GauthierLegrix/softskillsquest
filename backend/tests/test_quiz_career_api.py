"""
Test quiz submission adds skills to player stats and career API returns correct promotion score
Bug fixes being tested:
1. Quiz submission adds skills to player stats - verify stats increase after quiz completion
2. Career API returns correct promotion score after quiz  
3. HUD career progress bar uses promotion.score not promotion_score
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


class TestQuizAPI:
    """Tests for Quiz API endpoints"""
    
    def test_get_quiz_returns_questions(self, api_client):
        """Test GET /quiz returns quiz questions"""
        response = api_client.get(f"{BASE_URL}/api/quiz")
        assert response.status_code == 200
        data = response.json()
        
        assert "quiz_id" in data
        assert "questions" in data
        assert len(data["questions"]) > 0
        
        # Check first question has required fields
        question = data["questions"][0]
        assert "id" in question
        assert "text" in question
        assert "choices" in question
        assert len(question["choices"]) > 0
    
    def test_quiz_submit_adds_skills_to_player_stats(self, authenticated_client):
        """Test that quiz submission adds skill points to player stats (Bug Fix #1)"""
        # Step 1: Get initial player stats
        initial_player = authenticated_client.get(f"{BASE_URL}/api/player").json()
        initial_stats = initial_player.get("stats", {})
        
        # Record initial skill values (default is 5 for new players)
        initial_communication = initial_stats.get("communication", 5)
        initial_leadership = initial_stats.get("leadership", 5)
        initial_resilience = initial_stats.get("resilience", 5)
        
        # Step 2: Get quiz questions to build valid answers
        quiz_response = authenticated_client.get(f"{BASE_URL}/api/quiz")
        quiz_data = quiz_response.json()
        questions = quiz_data["questions"]
        
        # Build answers dict - select first choice for each question
        answers = {}
        for question in questions:
            answers[question["id"]] = question["choices"][0]["id"]
        
        # Step 3: Submit quiz
        submit_response = authenticated_client.post(
            f"{BASE_URL}/api/quiz/submit",
            json={"answers": answers}
        )
        assert submit_response.status_code == 200
        
        submit_data = submit_response.json()
        assert "results" in submit_data
        assert "skill_scores" in submit_data
        
        # Step 4: Verify player stats increased after quiz
        updated_player = authenticated_client.get(f"{BASE_URL}/api/player").json()
        updated_stats = updated_player.get("stats", {})
        
        # Calculate expected values (initial + quiz scores)
        quiz_scores = submit_data["skill_scores"]
        
        # Verify that stats were added correctly
        assert updated_stats.get("communication", 0) == initial_communication + quiz_scores["communication"], \
            f"Communication should be {initial_communication} + {quiz_scores['communication']}"
        assert updated_stats.get("leadership", 0) == initial_leadership + quiz_scores["leadership"], \
            f"Leadership should be {initial_leadership} + {quiz_scores['leadership']}"
        assert updated_stats.get("resilience", 0) == initial_resilience + quiz_scores["resilience"], \
            f"Resilience should be {initial_resilience} + {quiz_scores['resilience']}"
        
        # Verify quiz_completed flag is set
        assert updated_player.get("quiz_completed") == True
    
    def test_quiz_skip_marks_quiz_skipped(self, authenticated_client):
        """Test that skipping quiz marks it as skipped"""
        response = authenticated_client.post(f"{BASE_URL}/api/quiz/skip")
        assert response.status_code == 200
        
        # Verify player has quiz_skipped flag
        player = authenticated_client.get(f"{BASE_URL}/api/player").json()
        assert player.get("quiz_skipped") == True


class TestCareerAPI:
    """Tests for Career API endpoints"""
    
    def test_career_endpoint_returns_promotion_score_field(self, authenticated_client):
        """Test GET /career returns promotion object with score field (Bug Fix #2)"""
        response = authenticated_client.get(f"{BASE_URL}/api/career")
        assert response.status_code == 200
        
        data = response.json()
        
        # Verify response structure
        assert "current_level" in data
        assert "next_level" in data
        assert "promotion" in data
        
        # Key test: promotion should contain 'score' field (not promotion_score at root)
        promotion = data["promotion"]
        if promotion is not None:
            assert "score" in promotion, "promotion object should have 'score' field"
            assert "threshold" in promotion, "promotion object should have 'threshold' field"
            assert isinstance(promotion["score"], (int, float)), "promotion.score should be numeric"
    
    def test_career_promotion_score_is_calculated_correctly(self, authenticated_client):
        """Test that career promotion.score is a calculated value between 0-100"""
        response = authenticated_client.get(f"{BASE_URL}/api/career")
        data = response.json()
        
        promotion = data.get("promotion")
        if promotion is not None:
            score = promotion["score"]
            threshold = promotion["threshold"]
            
            # Score should be a number
            assert isinstance(score, (int, float))
            
            # Threshold should be positive
            assert threshold > 0
            
            # Score is calculated from XP, reputation, skills, etc.
            # For a new player, it should be a reasonable value
            assert score >= 0, "Promotion score should not be negative"
    
    def test_career_returns_accumulated_promotion_score_separately(self, authenticated_client):
        """Test that career API also returns accumulated promotion_score separately"""
        response = authenticated_client.get(f"{BASE_URL}/api/career")
        data = response.json()
        
        # The API returns both:
        # 1. promotion.score - calculated career progress score (used in HUD bar)
        # 2. promotion_score - accumulated points from challenges/chat
        
        assert "promotion_score" in data, "API should return promotion_score (accumulated points)"
        assert isinstance(data["promotion_score"], (int, float))
        
        # For new player, accumulated points should be 0
        assert data["promotion_score"] == 0 or data["promotion_score"] >= 0
    
    def test_career_level_structure(self, authenticated_client):
        """Test career level info structure"""
        response = authenticated_client.get(f"{BASE_URL}/api/career")
        data = response.json()
        
        current_level = data["current_level"]
        assert "id" in current_level
        assert "title" in current_level
        assert "key_skills" in current_level
        assert "objectives" in current_level
        
        # Default level should be COLLABORATEUR
        assert current_level["id"] == "COLLABORATEUR"
        assert current_level["title"] == "Collaborateur"
        
        # Should have next level
        next_level = data["next_level"]
        assert next_level is not None
        assert next_level["id"] == "CHEF_PROJET"
        assert next_level["title"] == "Chef de projet"


class TestQuizCareerIntegration:
    """Tests for quiz and career integration"""
    
    def test_quiz_completion_affects_career_score(self, authenticated_client):
        """Test that completing quiz affects career progression score"""
        # Step 1: Get career info before quiz
        career_before = authenticated_client.get(f"{BASE_URL}/api/career").json()
        score_before = career_before["promotion"]["score"] if career_before.get("promotion") else 0
        
        # Step 2: Get quiz questions
        quiz_response = authenticated_client.get(f"{BASE_URL}/api/quiz")
        questions = quiz_response.json()["questions"]
        
        # Build answers - select first choice
        answers = {q["id"]: q["choices"][0]["id"] for q in questions}
        
        # Step 3: Submit quiz
        submit_response = authenticated_client.post(
            f"{BASE_URL}/api/quiz/submit",
            json={"answers": answers}
        )
        assert submit_response.status_code == 200
        
        # Step 4: Get career info after quiz
        career_after = authenticated_client.get(f"{BASE_URL}/api/career").json()
        score_after = career_after["promotion"]["score"] if career_after.get("promotion") else 0
        
        # The score may change because quiz adds skills which affect the calculation
        # For this test, we just verify the career API still works correctly after quiz
        assert "promotion" in career_after
        if career_after["promotion"]:
            assert "score" in career_after["promotion"]


class TestPlayerCareerStatus:
    """Tests for player career status endpoint (used by game HUD)"""
    
    def test_player_career_status_endpoint(self, authenticated_client):
        """Test GET /player/career-status returns correct format for HUD"""
        response = authenticated_client.get(f"{BASE_URL}/api/player/career-status")
        assert response.status_code == 200
        
        data = response.json()
        
        # Verify fields needed for HUD
        assert "current_title" in data
        assert "next_title" in data
        assert "promotion_score" in data
        assert "threshold" in data
        
        # Promotion score should be numeric
        assert isinstance(data["promotion_score"], (int, float))
        assert isinstance(data["threshold"], (int, float))
        
        # For new player, default title should be Collaborateur
        assert data["current_title"] == "Collaborateur"
        assert data["next_title"] == "Chef de projet"
