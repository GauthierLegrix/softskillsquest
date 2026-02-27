from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
import jwt
from passlib.context import CryptContext

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'soft_skills_quest')]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET', 'soft-skills-quest-secret-key-2024')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Security
security = HTTPBearer()

app = FastAPI(title="Soft Skills Quest API")
api_router = APIRouter(prefix="/api")

# ============== MODELS ==============

# Auth Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    username: str
    selected_avatar: str = "homme_1"  # Default avatar
    role: str = "collaborateur"  # collaborateur or rh

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    username: str
    role: str = "collaborateur"
    created_at: datetime

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

# Game Models
class PlayerStats(BaseModel):
    communication: int = 5
    leadership: int = 5
    resilience: int = 5
    influence: int = 5
    organisation: int = 5
    relationnel: int = 5
    analyse: int = 5
    adaptabilite: int = 5

class ReputationMetrics(BaseModel):
    reputation_internal: int = 50
    credibility_managerial: int = 50
    trust_social: int = 50

class NPCRelationship(BaseModel):
    npc_id: str
    relationship_score: int = 0
    trust: int = 50
    respect: int = 50
    affinity: int = 50
    hidden_grudge: int = 0
    interaction_count: int = 0
    last_interaction: Optional[datetime] = None

class QuestProgress(BaseModel):
    quest_id: str
    status: str = "not_started"  # not_started, in_progress, completed
    current_state: Optional[str] = None
    choices_made: List[str] = []
    completed_at: Optional[datetime] = None

# Challenge Models
class ChallengeReward(BaseModel):
    xp: int = 0
    stats: Dict[str, int] = {}  # e.g., {"influence": 5, "adaptabilite": 5}

class ChallengePenalty(BaseModel):
    stats: Dict[str, int] = {}  # e.g., {"influence": -5}

class ChallengeProgress(BaseModel):
    challenge_id: str
    status: str = "locked"  # locked, available, in_progress, completed, failed
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    messages_sent: int = 0  # For conversation challenges

# Career System Models
class CareerLevel(BaseModel):
    level_id: str  # COLLABORATEUR, CHEF_PROJET, REFERENT, MANAGER, RESP_DEPT, DIRECTOR, CEO
    title: str
    key_skills: List[str]  # 3 main skills for this role
    objectives: List[str]
    unlocked_at: Optional[datetime] = None

CAREER_LEVELS = {
    "COLLABORATEUR": {
        "order": 1,
        "title": "Collaborateur",
        "key_skills": ["communication", "resilience", "organisation"],
        "objectives": ["Comprendre la culture", "Gagner la confiance", "Faire ses preuves"],
        "next_level": "CHEF_PROJET",
        "promotion_weights": None,  # Starting level
    },
    "CHEF_PROJET": {
        "order": 2,
        "title": "Chef de projet",
        "key_skills": ["organisation", "influence", "communication"],
        "objectives": ["Livrer des projets", "Coordonner sans imposer", "Gérer plusieurs parties prenantes"],
        "next_level": "REFERENT",
        "promotion_weights": {
            "xp": 0.20,
            "reputation": 0.25,
            "credibility": 0.0,  # Not used for this level
            "skills": 0.25,
            "relationships": 0.20,
            "stress_penalty": 0.10,
            "threshold": 65
        },
    },
    "REFERENT": {
        "order": 3,
        "title": "Lead / Référent",
        "key_skills": ["influence", "analyse", "leadership"],
        "objectives": ["Devenir expert technique", "Guider les juniors", "Innover"],
        "next_level": "MANAGER",
        "promotion_weights": None,  # To be defined later
    },
    "MANAGER": {
        "order": 4,
        "title": "Manager",
        "key_skills": ["leadership", "relationnel", "communication"],
        "objectives": ["Gérer une équipe", "Développer les talents", "Atteindre les objectifs"],
        "next_level": "RESP_DEPT",
        "promotion_weights": None,
    },
    "RESP_DEPT": {
        "order": 5,
        "title": "Responsable de département",
        "key_skills": ["organisation", "leadership", "influence"],
        "objectives": ["Piloter un département", "Définir la stratégie", "Gérer les budgets"],
        "next_level": "DIRECTOR",
        "promotion_weights": None,
    },
    "DIRECTOR": {
        "order": 6,
        "title": "Director",
        "key_skills": ["analyse", "leadership", "resilience"],
        "objectives": ["Vision stratégique", "Transformation", "Relations C-level"],
        "next_level": "CEO",
        "promotion_weights": None,
    },
    "CEO": {
        "order": 7,
        "title": "CEO",
        "key_skills": ["leadership", "influence", "communication"],
        "objectives": ["Diriger l'entreprise", "Inspirer", "Prendre les grandes décisions"],
        "next_level": None,
        "promotion_weights": None,
    },
}

class PlayerCreate(BaseModel):
    avatar_name: str

class PlayerProfile(BaseModel):
    id: str
    user_id: str
    avatar_name: str
    level: int = 1
    xp: int = 0
    xp_to_next_level: int = 100
    global_xp: int = 0  # Total XP accumulated (never resets)
    stats: PlayerStats
    reputation: ReputationMetrics
    stress: int = 20
    stress_history: List[int] = []  # Last 5 quest stress levels
    career_level: str = "COLLABORATEUR"  # Current career level
    talents: List[str] = []
    inventory: List[Dict[str, Any]] = []
    badges: List[Dict[str, Any]] = []
    current_day: int = 1
    current_chapter: int = 1
    relationships: List[NPCRelationship] = []
    quest_progress: List[QuestProgress] = []
    created_at: datetime
    updated_at: datetime

class GameSave(BaseModel):
    id: str
    user_id: str
    player_profile: Dict[str, Any]
    saved_at: datetime = Field(default_factory=datetime.utcnow)

class ChoiceEffect(BaseModel):
    type: str
    stat: Optional[str] = None
    delta: Optional[int] = None
    npc_id: Optional[str] = None
    metric: Optional[str] = None

class ApplyChoiceRequest(BaseModel):
    quest_id: str
    choice_id: str
    effects: List[Dict[str, Any]]

# Chat Model
class NPCChatRequest(BaseModel):
    npc_id: str
    message: str
    chat_history: List[Dict[str, str]] = []

# ============== NPC DATA ==============

NPCS = [
    {
        "npc_id": "NPC_MARC_SENIOR",
        "name": "Marc Delcourt",
        "role": "Expert Senior",
        "location": "Open space / Salle réunion",
        "personality_tags": ["Dominant", "Cynique", "Compétitif"],
        "dominant_skills": ["Analyse", "Expertise métier"],
        "fragilities": ["Collaboration", "Intelligence émotionnelle"],
        "personality_coefficients": {
            "dominance_sensitivity": 1.3,
            "empathy_receptivity": 0.8,
            "authority_resistance": 1.2,
            "ego_level": 1.4
        },
        "avatar_color": "#8B0000"
    },
    {
        "npc_id": "NPC_SARAH_MANAGER",
        "name": "Sarah Klein",
        "role": "Manager",
        "location": "Bureau manager",
        "personality_tags": ["Pragmatique", "Orientée résultats", "Pression élevée"],
        "dominant_skills": ["Organisation", "Leadership"],
        "fragilities": ["Empathie", "Gestion du stress"],
        "personality_coefficients": {
            "dominance_sensitivity": 1.1,
            "empathy_receptivity": 0.7,
            "authority_resistance": 0.9,
            "ego_level": 1.2
        },
        "avatar_color": "#4169E1"
    },
    {
        "npc_id": "NPC_JULIEN_JUNIOR",
        "name": "Julien Moreau",
        "role": "Collègue junior",
        "location": "Open space",
        "personality_tags": ["Enthousiaste", "Inexpérimenté", "Influençable"],
        "dominant_skills": ["Initiative"],
        "fragilities": ["Organisation", "Résilience"],
        "personality_coefficients": {
            "dominance_sensitivity": 0.8,
            "empathy_receptivity": 1.3,
            "authority_resistance": 0.6,
            "ego_level": 0.7
        },
        "avatar_color": "#32CD32"
    },
    {
        "npc_id": "NPC_AMINA_RH",
        "name": "Amina Rahmani",
        "role": "RH",
        "location": "Bureau RH",
        "personality_tags": ["Diplomate", "Observatrice", "Neutre"],
        "dominant_skills": ["Relationnel", "Gestion conflits"],
        "fragilities": ["Influence stratégique"],
        "personality_coefficients": {
            "dominance_sensitivity": 0.9,
            "empathy_receptivity": 1.4,
            "authority_resistance": 1.0,
            "ego_level": 0.8
        },
        "avatar_color": "#9370DB"
    },
    {
        "npc_id": "NPC_THOMAS_CEO",
        "name": "Thomas Varga",
        "role": "CEO",
        "location": "Bureau CEO",
        "personality_tags": ["Visionnaire", "Calme", "Stratège"],
        "dominant_skills": ["Pensée stratégique", "Leadership"],
        "fragilities": ["Détail opérationnel"],
        "personality_coefficients": {
            "dominance_sensitivity": 1.0,
            "empathy_receptivity": 1.0,
            "authority_resistance": 1.5,
            "ego_level": 1.3
        },
        "avatar_color": "#FFD700"
    },
    {
        "npc_id": "NPC_CLARA_COMM",
        "name": "Clara Mendes",
        "role": "Responsable communication",
        "location": "Salle conférence",
        "personality_tags": ["Charismatique", "Sociale", "Ambitieuse"],
        "dominant_skills": ["Communication", "Influence"],
        "fragilities": ["Analyse"],
        "personality_coefficients": {
            "dominance_sensitivity": 1.0,
            "empathy_receptivity": 1.2,
            "authority_resistance": 0.8,
            "ego_level": 1.1
        },
        "avatar_color": "#FF69B4"
    },
    {
        "npc_id": "NPC_HUGO_IT",
        "name": "Hugo Lambert",
        "role": "IT / Support technique",
        "location": "Coin imprimante / IT desk",
        "personality_tags": ["Introverti", "Direct", "Factuel"],
        "dominant_skills": ["Analyse", "Résolution problème"],
        "fragilities": ["Communication sociale"],
        "personality_coefficients": {
            "dominance_sensitivity": 0.7,
            "empathy_receptivity": 0.9,
            "authority_resistance": 1.1,
            "ego_level": 0.8
        },
        "avatar_color": "#708090"
    },
    {
        "npc_id": "NPC_LEA_COMMERCIAL",
        "name": "Léa Fournier",
        "role": "Responsable commerciale",
        "location": "Open space",
        "personality_tags": ["Persuasive", "Énergique", "Orientée résultat"],
        "dominant_skills": ["Influence", "Négociation"],
        "fragilities": ["Collaboration"],
        "personality_coefficients": {
            "dominance_sensitivity": 1.2,
            "empathy_receptivity": 1.0,
            "authority_resistance": 0.9,
            "ego_level": 1.2
        },
        "avatar_color": "#FF6347"
    },
    {
        "npc_id": "NPC_ANTOINE_FINANCE",
        "name": "Antoine Girard",
        "role": "Contrôle financier",
        "location": "Bureau finance",
        "personality_tags": ["Rigoureux", "Conservateur", "Méfiant"],
        "dominant_skills": ["Organisation", "Souci du détail"],
        "fragilities": ["Flexibilité"],
        "personality_coefficients": {
            "dominance_sensitivity": 0.9,
            "empathy_receptivity": 0.6,
            "authority_resistance": 1.3,
            "ego_level": 1.0
        },
        "avatar_color": "#2F4F4F"
    },
    {
        "npc_id": "NPC_SOFIA_CONSULTANT",
        "name": "Sofia Petrov",
        "role": "Consultante externe",
        "location": "Salle réunion",
        "personality_tags": ["Confiante", "Stratégique"],
        "dominant_skills": ["Analyse", "Influence"],
        "fragilities": ["Empathie"],
        "personality_coefficients": {
            "dominance_sensitivity": 1.1,
            "empathy_receptivity": 0.8,
            "authority_resistance": 1.2,
            "ego_level": 1.3
        },
        "avatar_color": "#800080"
    },
    {
        "npc_id": "NPC_LUCAS_DISCRET",
        "name": "Lucas Nguyen",
        "role": "Employé discret",
        "location": "Cafétéria",
        "personality_tags": ["Silencieux", "Loyal", "Sensible au climat"],
        "dominant_skills": ["Relationnel"],
        "fragilities": ["Confiance en soi"],
        "personality_coefficients": {
            "dominance_sensitivity": 0.6,
            "empathy_receptivity": 1.5,
            "authority_resistance": 0.5,
            "ego_level": 0.5
        },
        "avatar_color": "#20B2AA"
    },
    {
        "npc_id": "NPC_EMMA_BIENETRE",
        "name": "Emma Rossi",
        "role": "Responsable bien-être",
        "location": "Salle détente",
        "personality_tags": ["Positive", "Empathique", "Motivante"],
        "dominant_skills": ["Intelligence émotionnelle", "Motivation"],
        "fragilities": ["Autorité"],
        "personality_coefficients": {
            "dominance_sensitivity": 0.7,
            "empathy_receptivity": 1.6,
            "authority_resistance": 0.6,
            "ego_level": 0.6
        },
        "avatar_color": "#FFA07A"
    }
]

# ============== SOFT SKILLS QUIZ DATA ==============

SOFT_SKILLS_QUIZ = {
    "quiz_id": "SOFT_SKILLS_SCAN",
    "title": "Soft Skills Scan",
    "description": "Découvre tes compétences relationnelles dominantes",
    "questions": [
        {
            "id": "Q1",
            "text": "Un projet prend du retard. Que fais-tu ?",
            "choices": [
                {"id": "A", "text": "Je rassemble l'équipe pour clarifier la situation.", "skills": {"communication": 2, "leadership": 2}},
                {"id": "B", "text": "Je restructure le planning immédiatement.", "skills": {"organisation": 2, "leadership": 2}},
                {"id": "C", "text": "J'analyse les causes précises du retard.", "skills": {"analyse": 2, "organisation": 2}},
                {"id": "D", "text": "Je garde mon calme et j'avance malgré la pression.", "skills": {"resilience": 2, "adaptabilite": 2}}
            ]
        },
        {
            "id": "Q2",
            "text": "Un collègue conteste ton idée en réunion.",
            "choices": [
                {"id": "A", "text": "Je reformule mon idée pour la rendre plus claire.", "skills": {"communication": 2, "influence": 2}},
                {"id": "B", "text": "Je cherche un compromis gagnant-gagnant.", "skills": {"relationnel": 2, "influence": 2}},
                {"id": "C", "text": "J'argumente avec des faits précis.", "skills": {"analyse": 2, "influence": 2}},
                {"id": "D", "text": "Je prends du recul avant de répondre.", "skills": {"resilience": 2, "adaptabilite": 2}}
            ]
        },
        {
            "id": "Q3",
            "text": "Tu as plusieurs tâches urgentes en même temps.",
            "choices": [
                {"id": "A", "text": "Je priorise et fais une liste claire.", "skills": {"organisation": 2, "leadership": 2}},
                {"id": "B", "text": "Je délègue si possible.", "skills": {"leadership": 2, "analyse": 2}},
                {"id": "C", "text": "J'analyse l'impact de chaque tâche.", "skills": {"analyse": 2, "influence": 2}},
                {"id": "D", "text": "Je m'adapte en temps réel selon les imprévus.", "skills": {"adaptabilite": 2, "resilience": 2}}
            ]
        },
        {
            "id": "Q4",
            "text": "Un client est mécontent.",
            "choices": [
                {"id": "A", "text": "Je l'écoute attentivement.", "skills": {"relationnel": 2, "communication": 2}},
                {"id": "B", "text": "Je propose une solution rapidement.", "skills": {"leadership": 2, "adaptabilite": 2}},
                {"id": "C", "text": "Je garde mon calme malgré la tension.", "skills": {"resilience": 2, "adaptabilite": 2}},
                {"id": "D", "text": "Je reformule son besoin pour mieux comprendre.", "skills": {"communication": 2, "analyse": 2}}
            ]
        },
        {
            "id": "Q5",
            "text": "On te confie un projet flou et mal défini.",
            "choices": [
                {"id": "A", "text": "Je pose des questions pour clarifier.", "skills": {"communication": 2, "analyse": 2}},
                {"id": "B", "text": "Je structure un plan d'action.", "skills": {"organisation": 2, "leadership": 2}},
                {"id": "C", "text": "J'avance malgré l'incertitude.", "skills": {"adaptabilite": 2, "resilience": 2}},
                {"id": "D", "text": "Je cherche à aligner tout le monde autour d'une vision.", "skills": {"leadership": 2, "influence": 2}}
            ]
        },
        {
            "id": "Q6",
            "text": "Un changement imprévu bouleverse ton organisation.",
            "choices": [
                {"id": "A", "text": "J'ajuste mes priorités.", "skills": {"organisation": 2, "adaptabilite": 2}},
                {"id": "B", "text": "Je motive l'équipe à rester positive.", "skills": {"leadership": 2, "relationnel": 2}},
                {"id": "C", "text": "J'analyse rapidement les nouvelles contraintes.", "skills": {"analyse": 2, "organisation": 2}},
                {"id": "D", "text": "Je garde confiance malgré la pression.", "skills": {"resilience": 2, "adaptabilite": 2}}
            ]
        },
        {
            "id": "Q7",
            "text": "Tu dois convaincre quelqu'un d'adopter ton idée.",
            "choices": [
                {"id": "A", "text": "Je construis un argumentaire logique.", "skills": {"analyse": 2, "influence": 2}},
                {"id": "B", "text": "J'adapte mon discours à la personne.", "skills": {"communication": 2, "adaptabilite": 2}},
                {"id": "C", "text": "Je crée un climat de confiance.", "skills": {"relationnel": 2, "influence": 2}},
                {"id": "D", "text": "J'affirme ma position avec assurance.", "skills": {"leadership": 2, "influence": 2}}
            ]
        },
        {
            "id": "Q8",
            "text": "Un conflit éclate dans ton équipe.",
            "choices": [
                {"id": "A", "text": "Je facilite le dialogue.", "skills": {"communication": 2, "relationnel": 2}},
                {"id": "B", "text": "J'essaie de comprendre les deux points de vue.", "skills": {"analyse": 2, "relationnel": 2}},
                {"id": "C", "text": "Je tranche rapidement pour avancer.", "skills": {"leadership": 2, "organisation": 2}},
                {"id": "D", "text": "Je garde une posture neutre et stable.", "skills": {"resilience": 2, "adaptabilite": 2}}
            ]
        },
        {
            "id": "Q9",
            "text": "On te donne un objectif ambitieux.",
            "choices": [
                {"id": "A", "text": "Je découpe en étapes concrètes.", "skills": {"organisation": 2, "analyse": 2}},
                {"id": "B", "text": "Je motive les autres à me suivre.", "skills": {"leadership": 2, "influence": 2}},
                {"id": "C", "text": "J'analyse les risques.", "skills": {"analyse": 2, "resilience": 2}},
                {"id": "D", "text": "Je persévère même si c'est difficile.", "skills": {"resilience": 2, "adaptabilite": 2}}
            ]
        },
        {
            "id": "Q10",
            "text": "Tu arrives dans un environnement totalement nouveau.",
            "choices": [
                {"id": "A", "text": "J'observe et j'analyse avant d'agir.", "skills": {"analyse": 2, "adaptabilite": 2}},
                {"id": "B", "text": "Je crée rapidement du lien avec les autres.", "skills": {"relationnel": 2, "communication": 2}},
                {"id": "C", "text": "Je teste différentes approches.", "skills": {"adaptabilite": 2, "leadership": 2}},
                {"id": "D", "text": "Je communique pour comprendre les attentes.", "skills": {"communication": 2, "relationnel": 2}}
            ]
        }
    ],
    "interpretation": {
        "0-6": {"level": "À développer", "emoji": "🔴"},
        "8-12": {"level": "Fonctionnelle", "emoji": "🟡"},
        "14-16": {"level": "Forte", "emoji": "🟢"},
        "18+": {"level": "Dominante", "emoji": "⭐"}
    }
}

# ============== QUEST DATA ==============

# List to store all quests
ALL_QUESTS = []

QUEST_001 = {
    "quest_id": "Q001_REUNION_TENDUE",
    "version": "1.0.0",
    "title": "La réunion tendue",
    "chapter": 1,
    "summary": "Ta première présentation est interrompue par Marc. Tu dois garder le contrôle sans casser la dynamique d'équipe.",
    "quest_giver_npc_id": "NPC_SARAH_MANAGER",
    "primary_npc_ids": ["NPC_MARC_SENIOR"],
    "location": {
        "map_id": "NOVA_FLOOR_01",
        "required_room_id": "ROOM_MEETING_SMALL",
        "trigger_zone_id": "ZONE_MEETING_TABLE"
    },
    "availability": {
        "requires_quests_completed": [],
        "requires_player_level_min": 1,
        "requires_time": {
            "day_min": 1,
            "day_max": 5,
            "time_block": "MORNING"
        }
    },
    "objectives": [
        {
            "id": "OBJ_1", 
            "type": "GO_TO_ZONE", 
            "zone": {"x_min": 0.6, "x_max": 1.0, "y_min": 0.0, "y_max": 0.5},
            "text": "Aller dans la salle de réunion"
        },
        {
            "id": "OBJ_2", 
            "type": "INTERACT_MARKER", 
            "marker": {"x": 0.79, "y": 0.38, "icon": "easel", "label": "Présentation"},
            "text": "Lancer ta présentation"
        },
        {
            "id": "OBJ_3", 
            "type": "DIALOGUE_CHOICE", 
            "wait_seconds": 5,
            "npcs": ["NPC_SARAH_MANAGER", "NPC_MARC_SENIOR"],
            "text": "Répondre à l'interruption de Marc"
        },
        {
            "id": "OBJ_4", 
            "type": "LEAVE_ZONE", 
            "zone": {"x_min": 0.6, "x_max": 1.0, "y_min": 0.0, "y_max": 0.5},
            "text": "Terminer la réunion"
        }
    ],
    "tags": ["meeting", "conflict", "communication", "first_impression"],
    "recommended_stats": {"COMMUNICATION": 5, "RESILIENCE": 4},
    "state_machine": {
        "start_state": "S0_ENTER_ROOM",
        "states": [
            {
                "id": "S0_ENTER_ROOM",
                "type": "TRIGGER",
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S1_INTRO"}]
            },
            {
                "id": "S1_INTRO",
                "type": "DIALOGUE_SCENE",
                "participants": [
                    {"npc_id": "NPC_SARAH_MANAGER", "role": "moderator"},
                    {"npc_id": "NPC_MARC_SENIOR", "role": "challenger"},
                    {"npc_id": "NPC_JULIEN_JUNIOR", "role": "observer"}
                ],
                "dialogue": [
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Bon. On a 15 minutes. À toi.", "emote": "neutral"},
                    {"speaker": "PLAYER", "text": "Merci. Je propose une méthode simple pour sécuriser nos délais : un point hebdo, une liste priorisée, et un responsable par tâche."},
                    {"speaker": "NPC_MARC_SENIOR", "text": "Franchement, on a déjà essayé ce genre de méthode. Ça ne marche jamais ici.", "emote": "smirk"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S2_CHOICE"}]
            },
            {
                "id": "S2_CHOICE",
                "type": "CHOICE",
                "prompt": "Marc te coupe devant tout le monde. Tu réponds comment ?",
                "choices": [
                    {
                        "id": "C_A_DEFENSIVE",
                        "label": "« Si ça n'a pas marché, c'est peut-être parce que ça n'a pas été bien appliqué. »",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "LEADERSHIP", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "COMMUNICATION", "delta": 1},
                            {"type": "STAT_DELTA", "stat": "RELATIONNEL", "delta": -2},
                            {"type": "STAT_DELTA", "stat": "RESILIENCE", "delta": 1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_MARC_SENIOR", "delta": -12},
                            {"type": "REPUTATION_DELTA", "metric": "TRUST_SOCIAL", "delta": -3},
                            {"type": "STRESS_DELTA", "delta": 8}
                        ],
                        "next_state": "S3_OUTCOME_A",
                        "feedback": "Tu as défendu ton idée, mais le ton peut être perçu comme accusateur. Pense à valider le vécu de l'autre avant de corriger."
                    },
                    {
                        "id": "C_B_CURIOUS",
                        "label": "« Merci Marc. Tu peux nous dire ce qui n'avait pas fonctionné à l'époque ? »",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "COMMUNICATION", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "RELATIONNEL", "delta": 3},
                            {"type": "STAT_DELTA", "stat": "LEADERSHIP", "delta": 1},
                            {"type": "STAT_DELTA", "stat": "RESILIENCE", "delta": 1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_MARC_SENIOR", "delta": 6},
                            {"type": "REPUTATION_DELTA", "metric": "REPUTATION_INTERNAL", "delta": 2},
                            {"type": "STRESS_DELTA", "delta": -4}
                        ],
                        "next_state": "S3_OUTCOME_B",
                        "feedback": "Tu as transformé la critique en information utile. Demander le 'pourquoi' baisse la tension et augmente ta crédibilité."
                    },
                    {
                        "id": "C_C_CONTROL",
                        "label": "« On en discute juste après. Là je termine et on prend 3 minutes de Q/R. »",
                        "conditions": [{"type": "STAT_MIN", "stat": "LEADERSHIP", "value": 4}],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "LEADERSHIP", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "COMMUNICATION", "delta": 1},
                            {"type": "STAT_DELTA", "stat": "RELATIONNEL", "delta": -1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_MARC_SENIOR", "delta": -4},
                            {"type": "REPUTATION_DELTA", "metric": "CREDIBILITY_MANAGERIAL", "delta": 2},
                            {"type": "STRESS_DELTA", "delta": 2}
                        ],
                        "next_state": "S3_OUTCOME_C",
                        "feedback": "Tu as repris la main et structuré l'échange. Attention : si tu fermes trop vite, l'autre peut se sentir ignoré."
                    },
                    {
                        "id": "C_D_IGNORE",
                        "label": "Ignorer et continuer la présentation.",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "LEADERSHIP", "delta": -1},
                            {"type": "STAT_DELTA", "stat": "COMMUNICATION", "delta": -1},
                            {"type": "STAT_DELTA", "stat": "RELATIONNEL", "delta": -2},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_MARC_SENIOR", "delta": -8},
                            {"type": "REPUTATION_DELTA", "metric": "REPUTATION_INTERNAL", "delta": -2},
                            {"type": "STRESS_DELTA", "delta": 6}
                        ],
                        "next_state": "S3_OUTCOME_D",
                        "feedback": "Ignorer une objection peut te faire perdre en autorité. Un accusé de réception bref suffit souvent à garder le contrôle."
                    },
                    {
                        "id": "C_E_TALENT_STORYTELLING",
                        "label": "« Justement, je veux éviter qu'on revive ça. Je vous montre en 60 secondes comment on sécurise l'exécution, pas la théorie. »",
                        "conditions": [{"type": "HAS_TALENT", "talent_id": "TALENT_INFLUENCE_STORYTELLING"}],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "INFLUENCE", "delta": 3},
                            {"type": "STAT_DELTA", "stat": "COMMUNICATION", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "LEADERSHIP", "delta": 1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_MARC_SENIOR", "delta": 2},
                            {"type": "REPUTATION_DELTA", "metric": "REPUTATION_INTERNAL", "delta": 3},
                            {"type": "STRESS_DELTA", "delta": -2}
                        ],
                        "next_state": "S3_OUTCOME_E",
                        "feedback": "Tu as cadré la discussion et rendu ton message concret. Le storytelling transforme la résistance en curiosité."
                    }
                ]
            },
            {
                "id": "S3_OUTCOME_A",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_MARC_SENIOR", "text": "Ah bon ? Donc tu dis qu'on ne sait pas bosser ici ?", "emote": "angry"},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "On redescend. Continue, mais reste factuel.", "emote": "stern"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S3_OUTCOME_B",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_MARC_SENIOR", "text": "Personne ne suivait. Et dès qu'il y avait un feu, tout sautait.", "emote": "neutral"},
                    {"speaker": "PLAYER", "text": "OK. Donc le point de fragilité c'était le suivi. Justement, la méthode ajoute un responsable et un rituel court."},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Bien. C'est concret. Continue."}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S3_OUTCOME_C",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_MARC_SENIOR", "text": "Mouais.", "emote": "annoyed"},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "OK. Termine. On prend tes questions ensuite."}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S3_OUTCOME_D",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_JULIEN_JUNIOR", "text": "(chuchote) Aïe…", "emote": "worried"},
                    {"speaker": "NPC_MARC_SENIOR", "text": "(soupire)", "emote": "disappointed"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S3_OUTCOME_E",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_MARC_SENIOR", "text": "Vas-y. Surprends-moi.", "emote": "smirk"},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Tu as une minute. Fais simple et solide."}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S4_WRAP_UP",
                "type": "RESOLUTION",
                "rewards": {
                    "xp": 120,
                    "items": [{"item_id": "ITEM_NOTEBOOK_METHOD", "qty": 1, "name": "Carnet de méthode", "description": "Ton support de méthode (sert d'élément de dialogue dans d'autres quêtes)."}],
                    "badges": [{"badge_id": "BADGE_FIRST_MEETING", "name": "Première réunion", "description": "Tu as survécu à ta première réunion sous tension."}]
                },
                "debrief": {
                    "headline": "Gérer une objection en public",
                    "skills_touched": [
                        {"skill_id": "SKILL_ASSERTIVITE", "label": "Assertivité", "level_hint": "Base→Intermédiaire"},
                        {"skill_id": "SKILL_COMMUNICATION", "label": "Communication", "level_hint": "Base→Intermédiaire"},
                        {"skill_id": "SKILL_ECOUTE_ACTIVE", "label": "Écoute active", "level_hint": "Base→Intermédiaire"},
                        {"skill_id": "SKILL_GESTION_STRESS", "label": "Gestion du stress", "level_hint": "Base"}
                    ],
                    "next_tip": "Astuce : reformule l'objection en une phrase neutre ('Si je comprends bien…') avant de proposer une solution."
                },
                "next_quest_id": "Q002_DEADLINE_IMPOSSIBLE"
            }
        ]
    }
}

QUEST_002 = {
    "quest_id": "Q002_DEADLINE_IMPOSSIBLE",
    "version": "1.0.0",
    "title": "Le deadline impossible",
    "chapter": 1,
    "summary": "Sarah t'annonce un délai serré sur un projet critique. Tu dois négocier ou t'adapter sans perdre ta crédibilité.",
    "quest_giver_npc_id": "NPC_SARAH_MANAGER",
    "primary_npc_ids": ["NPC_SARAH_MANAGER", "NPC_JULIEN_JUNIOR"],
    "location": {
        "map_id": "NOVA_FLOOR_01",
        "required_room_id": "ROOM_MANAGER_OFFICE",
        "trigger_zone_id": "ZONE_MANAGER_DESK"
    },
    "availability": {
        "requires_quests_completed": ["Q001_REUNION_TENDUE"],
        "requires_player_level_min": 1,
        "requires_time": {
            "day_min": 2,
            "day_max": 7,
            "time_block": "AFTERNOON"
        }
    },
    "objectives": [
        {
            "id": "OBJ_1", 
            "type": "GO_TO_ZONE", 
            "zone_id": "bureau_manager",
            "text": "Va voir Sarah dans son bureau."
        },
        {
            "id": "OBJ_2", 
            "type": "DIALOGUE_CHOICE", 
            "target_npc": "NPC_SARAH_MANAGER", 
            "text": "Écoute Sarah et réponds à sa demande.",
            "button_label": "Écouter",
            "button_icon": "ear"
        },
        {
            "id": "OBJ_3", 
            "type": "LEAVE_ZONE", 
            "zone_id": "bureau_manager",
            "text": "Sors du bureau de Sarah."
        },
        {
            "id": "OBJ_4", 
            "type": "GO_TO_MARKER", 
            "marker": {
                "x": 0.25,
                "y": 0.33,
                "label": "Ton bureau",
                "color": "orange"
            },
            "text": "Retourne à ton bureau."
        }
    ],
    "tags": ["deadline", "negotiation", "stress", "time_management"],
    "recommended_stats": {"ORGANISATION": 5, "RESILIENCE": 4, "COMMUNICATION": 4},
    "state_machine": {
        "start_state": "S0_ENTER_OFFICE",
        "states": [
            {
                "id": "S0_ENTER_OFFICE",
                "type": "TRIGGER",
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S1_INTRO"}]
            },
            {
                "id": "S1_INTRO",
                "type": "DIALOGUE_SCENE",
                "participants": [
                    {"npc_id": "NPC_SARAH_MANAGER", "role": "requester"}
                ],
                "dialogue": [
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Ah, tu tombes bien. J'ai une urgence.", "emote": "serious"},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Le client veut la livraison vendredi. C'était prévu pour dans deux semaines.", "emote": "stressed"},
                    {"speaker": "PLAYER", "text": "Vendredi ? C'est dans trois jours..."},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Je sais. Mais c'est un client stratégique. Qu'est-ce que tu proposes ?", "emote": "expectant"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S2_CHOICE"}]
            },
            {
                "id": "S2_CHOICE",
                "type": "CHOICE",
                "prompt": "Sarah attend ta réponse sur ce délai impossible. Comment réagis-tu ?",
                "choices": [
                    {
                        "id": "C_A_ACCEPT",
                        "label": "« OK, je vais tout faire pour y arriver. Je reste tard s'il le faut. »",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "RESILIENCE", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "ORGANISATION", "delta": -1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_SARAH_MANAGER", "delta": 5},
                            {"type": "REPUTATION_DELTA", "metric": "CREDIBILITY_MANAGERIAL", "delta": 2},
                            {"type": "STRESS_DELTA", "delta": 15}
                        ],
                        "next_state": "S3_OUTCOME_A",
                        "feedback": "Tu montres ta disponibilité, mais attention au risque de burnout. Accepter sans négocier peut créer un précédent."
                    },
                    {
                        "id": "C_B_NEGOTIATE",
                        "label": "« C'est serré. Qu'est-ce qu'on peut réduire du scope pour tenir le délai ? »",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "COMMUNICATION", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "ORGANISATION", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "LEADERSHIP", "delta": 1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_SARAH_MANAGER", "delta": 3},
                            {"type": "REPUTATION_DELTA", "metric": "CREDIBILITY_MANAGERIAL", "delta": 3},
                            {"type": "STRESS_DELTA", "delta": 5}
                        ],
                        "next_state": "S3_OUTCOME_B",
                        "feedback": "Excellente approche ! Négocier le périmètre plutôt que le délai montre ta maturité professionnelle."
                    },
                    {
                        "id": "C_C_REFUSE",
                        "label": "« Non, c'est impossible. Je refuse de m'engager sur quelque chose d'irréaliste. »",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "LEADERSHIP", "delta": -1},
                            {"type": "STAT_DELTA", "stat": "RESILIENCE", "delta": 1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_SARAH_MANAGER", "delta": -8},
                            {"type": "REPUTATION_DELTA", "metric": "CREDIBILITY_MANAGERIAL", "delta": -3},
                            {"type": "STRESS_DELTA", "delta": 10}
                        ],
                        "next_state": "S3_OUTCOME_C",
                        "feedback": "Dire non est parfois nécessaire, mais la formulation compte. Un refus brutal peut nuire à ta relation."
                    },
                    {
                        "id": "C_D_DELEGATE",
                        "label": "« Je peux le faire si Julien m'aide. On se répartit le travail. »",
                        "conditions": [{"type": "STAT_MIN", "stat": "RELATIONNEL", "value": 4}],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "LEADERSHIP", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "RELATIONNEL", "delta": 1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_SARAH_MANAGER", "delta": 4},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_JULIEN_JUNIOR", "delta": 2},
                            {"type": "REPUTATION_DELTA", "metric": "TRUST_SOCIAL", "delta": 2},
                            {"type": "STRESS_DELTA", "delta": 8}
                        ],
                        "next_state": "S3_OUTCOME_D",
                        "feedback": "Proposer une solution d'équipe montre ton sens du collectif et ta capacité à mobiliser les ressources."
                    }
                ]
            },
            {
                "id": "S3_OUTCOME_A",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Merci. Je savais que je pouvais compter sur toi.", "emote": "relieved"},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Tiens-moi au courant si tu as besoin de quelque chose.", "emote": "supportive"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S3_OUTCOME_B",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Bonne question. On peut reporter la partie analytics à la phase 2.", "emote": "thoughtful"},
                    {"speaker": "PLAYER", "text": "OK. Avec ça, c'est faisable. Je te fais un plan d'ici demain matin."},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Parfait. C'est exactement ce qu'il me fallait.", "emote": "satisfied"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S3_OUTCOME_C",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_SARAH_MANAGER", "text": "...", "emote": "disappointed"},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "D'accord. Je vais voir avec quelqu'un d'autre alors.", "emote": "cold"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S3_OUTCOME_D",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Bonne idée. Je vais lui en parler.", "emote": "approving"},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Vous formez une bonne équipe tous les deux.", "emote": "pleased"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S4_WRAP_UP",
                "type": "RESOLUTION",
                "rewards": {
                    "xp": 150,
                    "items": [{"item_id": "ITEM_PLANNING_TEMPLATE", "qty": 1, "name": "Template de planning", "description": "Un modèle pour mieux gérer les délais serrés."}],
                    "badges": [{"badge_id": "BADGE_DEADLINE_SURVIVOR", "name": "Survivant du deadline", "description": "Tu as géré ta première urgence client."}]
                },
                "debrief": {
                    "headline": "Gérer une demande urgente",
                    "skills_touched": [
                        {"skill_id": "SKILL_NEGOCIATION", "label": "Négociation", "level_hint": "Base→Intermédiaire"},
                        {"skill_id": "SKILL_GESTION_TEMPS", "label": "Gestion du temps", "level_hint": "Base→Intermédiaire"},
                        {"skill_id": "SKILL_ASSERTIVITE", "label": "Assertivité", "level_hint": "Base"}
                    ],
                    "next_tip": "Astuce : Face à une demande impossible, négocie toujours le périmètre plutôt que de dire non ou de tout accepter."
                },
                "next_quest_id": "Q003_CONFLIT_EQUIPE"
            }
        ]
    }
}

QUEST_003 = {
    "quest_id": "Q003_CONFLIT_EQUIPE",
    "version": "1.0.0",
    "title": "Le conflit d'équipe",
    "chapter": 1,
    "summary": "Une tension éclate entre Marc et Julien à la cafétéria. Tu dois intervenir ou observer sans prendre parti.",
    "quest_giver_npc_id": "NPC_EMMA_BIENETRE",
    "primary_npc_ids": ["NPC_EMMA_BIENETRE", "NPC_LUCAS_DISCRET"],
    "location": {
        "map_id": "NOVA_FLOOR_01",
        "required_room_id": "ROOM_CAFETERIA",
        "trigger_zone_id": "ZONE_COFFEE_CORNER"
    },
    "availability": {
        "requires_quests_completed": ["Q002_DEADLINE_IMPOSSIBLE"],
        "requires_player_level_min": 2,
        "requires_time": {
            "day_min": 3,
            "day_max": 10,
            "time_block": "MIDDAY"
        }
    },
    "objectives": [
        {
            "id": "OBJ_1", 
            "type": "CHAT_WITH_NPC", 
            "target_npc": "NPC_EMMA_BIENETRE", 
            "min_messages": 3,
            "text": "Discute avec Emma.",
            "button_label": "Discuter",
            "button_style": "yellow"
        },
        {
            "id": "OBJ_2", 
            "type": "GO_TO_MARKER", 
            "marker": {
                "x": 0.09,
                "y": 0.68,
                "label": "Machine à café",
                "icon": "cafe"
            },
            "text": "Va prendre un café.",
            "trigger_countdown": 5
        },
        {
            "id": "OBJ_3", 
            "type": "DIALOGUE_CHOICE", 
            "target_npc": "NPC_LUCAS_DISCRET", 
            "text": "Lucas t'interpelle.",
            "auto_trigger": True
        },
        {
            "id": "OBJ_4", 
            "type": "LEAVE_ZONE", 
            "zone_id": "salle_repos",
            "text": "Sors de la salle de repos."
        }
    ],
    "tags": ["conflict", "mediation", "team", "emotional_intelligence"],
    "recommended_stats": {"RELATIONNEL": 5, "COMMUNICATION": 4, "RESILIENCE": 4},
    "state_machine": {
        "start_state": "S0_ENTER_CAFE",
        "states": [
            {
                "id": "S0_ENTER_CAFE",
                "type": "TRIGGER",
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S1_INTRO"}]
            },
            {
                "id": "S1_INTRO",
                "type": "DIALOGUE_SCENE",
                "participants": [
                    {"npc_id": "NPC_LUCAS_DISCRET", "role": "informer"},
                    {"npc_id": "NPC_MARC_SENIOR", "role": "aggressor"},
                    {"npc_id": "NPC_JULIEN_JUNIOR", "role": "victim"}
                ],
                "dialogue": [
                    {"speaker": "NPC_LUCAS_DISCRET", "text": "(chuchote) Hé... tu arrives au bon moment. Ça chauffe là-bas.", "emote": "worried"},
                    {"speaker": "NPC_MARC_SENIOR", "text": "Non mais sérieusement, t'as fait quoi pendant deux jours ? C'est du travail de stagiaire ça !", "emote": "angry"},
                    {"speaker": "NPC_JULIEN_JUNIOR", "text": "Je... j'ai fait ce qu'on m'a demandé. C'est pas ma faute si les specs étaient floues.", "emote": "defensive"},
                    {"speaker": "NPC_LUCAS_DISCRET", "text": "(te regarde) Tu fais quoi ?", "emote": "questioning"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S2_CHOICE"}]
            },
            {
                "id": "S2_CHOICE",
                "type": "CHOICE",
                "prompt": "Le ton monte entre Marc et Julien. Plusieurs collègues observent la scène. Que fais-tu ?",
                "choices": [
                    {
                        "id": "C_A_MEDIATE",
                        "label": "« Hé, du calme. On peut discuter de ça tranquillement, non ? »",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "RELATIONNEL", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "COMMUNICATION", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "LEADERSHIP", "delta": 1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_MARC_SENIOR", "delta": -2},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_JULIEN_JUNIOR", "delta": 8},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_LUCAS_DISCRET", "delta": 5},
                            {"type": "REPUTATION_DELTA", "metric": "TRUST_SOCIAL", "delta": 4},
                            {"type": "STRESS_DELTA", "delta": 8}
                        ],
                        "next_state": "S3_OUTCOME_A",
                        "feedback": "Tu as osé intervenir. C'est courageux et ça peut désamorcer la situation, mais attention à ne pas devenir la cible."
                    },
                    {
                        "id": "C_B_SUPPORT_JULIEN",
                        "label": "« Marc, c'est peut-être pas le lieu pour régler ça. Julien, viens on va parler ailleurs. »",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "RELATIONNEL", "delta": 3},
                            {"type": "STAT_DELTA", "stat": "RESILIENCE", "delta": 1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_MARC_SENIOR", "delta": -6},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_JULIEN_JUNIOR", "delta": 12},
                            {"type": "REPUTATION_DELTA", "metric": "TRUST_SOCIAL", "delta": 3},
                            {"type": "STRESS_DELTA", "delta": 6}
                        ],
                        "next_state": "S3_OUTCOME_B",
                        "feedback": "Tu as protégé Julien, mais tu risques de te mettre Marc à dos. Parfois, prendre parti a des conséquences."
                    },
                    {
                        "id": "C_C_OBSERVE",
                        "label": "(Observer sans intervenir et prendre son café)",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "ANALYSE", "delta": 1},
                            {"type": "STAT_DELTA", "stat": "RELATIONNEL", "delta": -1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_JULIEN_JUNIOR", "delta": -3},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_LUCAS_DISCRET", "delta": -2},
                            {"type": "REPUTATION_DELTA", "metric": "TRUST_SOCIAL", "delta": -2},
                            {"type": "STRESS_DELTA", "delta": 3}
                        ],
                        "next_state": "S3_OUTCOME_C",
                        "feedback": "Tu as choisi la prudence. C'est parfois sage, mais les autres ont remarqué ton silence."
                    },
                    {
                        "id": "C_D_REDIRECT",
                        "label": "« Marc, t'as deux minutes ? Sarah m'a parlé d'un truc sur le projet, ça t'intéresse. »",
                        "conditions": [{"type": "STAT_MIN", "stat": "INFLUENCE", "value": 4}],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "INFLUENCE", "delta": 3},
                            {"type": "STAT_DELTA", "stat": "COMMUNICATION", "delta": 1},
                            {"type": "STAT_DELTA", "stat": "RELATIONNEL", "delta": 2},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_MARC_SENIOR", "delta": 2},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_JULIEN_JUNIOR", "delta": 5},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_LUCAS_DISCRET", "delta": 4},
                            {"type": "REPUTATION_DELTA", "metric": "REPUTATION_INTERNAL", "delta": 3},
                            {"type": "STRESS_DELTA", "delta": 2}
                        ],
                        "next_state": "S3_OUTCOME_D",
                        "feedback": "Malin ! Tu as détourné l'attention de Marc sans confrontation directe. Technique efficace de désescalade."
                    }
                ]
            },
            {
                "id": "S3_OUTCOME_A",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_MARC_SENIOR", "text": "De quoi tu te mêles ?", "emote": "irritated"},
                    {"speaker": "NPC_JULIEN_JUNIOR", "text": "Merci...", "emote": "grateful"},
                    {"speaker": "NPC_MARC_SENIOR", "text": "(soupire) Bon. On en reparle plus tard. Mais c'est pas fini.", "emote": "frustrated"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S3_OUTCOME_B",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_MARC_SENIOR", "text": "Super, maintenant il a besoin d'un garde du corps.", "emote": "sarcastic"},
                    {"speaker": "NPC_JULIEN_JUNIOR", "text": "Merci, vraiment. Je savais plus quoi dire.", "emote": "relieved"},
                    {"speaker": "NPC_LUCAS_DISCRET", "text": "(te fait un signe de tête approbateur)", "emote": "approving"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S3_OUTCOME_C",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_MARC_SENIOR", "text": "(continue à critiquer Julien)", "emote": "aggressive"},
                    {"speaker": "NPC_JULIEN_JUNIOR", "text": "(part précipitamment)", "emote": "upset"},
                    {"speaker": "NPC_LUCAS_DISCRET", "text": "(te regarde avec déception)", "emote": "disappointed"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S3_OUTCOME_D",
                "type": "DIALOGUE_SCENE",
                "dialogue": [
                    {"speaker": "NPC_MARC_SENIOR", "text": "Ah oui ? OK, montre-moi. (s'éloigne avec toi)", "emote": "interested"},
                    {"speaker": "NPC_JULIEN_JUNIOR", "text": "(te lance un regard reconnaissant)", "emote": "thankful"},
                    {"speaker": "NPC_LUCAS_DISCRET", "text": "(sourit discrètement)", "emote": "impressed"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_WRAP_UP"}]
            },
            {
                "id": "S4_WRAP_UP",
                "type": "RESOLUTION",
                "rewards": {
                    "xp": 180,
                    "items": [{"item_id": "ITEM_MEDIATION_GUIDE", "qty": 1, "name": "Guide de médiation", "description": "Un aide-mémoire pour gérer les conflits en équipe."}],
                    "badges": [{"badge_id": "BADGE_PEACEKEEPER", "name": "Gardien de la paix", "description": "Tu as navigué ton premier conflit d'équipe."}]
                },
                "debrief": {
                    "headline": "Gérer un conflit interpersonnel",
                    "skills_touched": [
                        {"skill_id": "SKILL_MEDIATION", "label": "Médiation", "level_hint": "Base→Intermédiaire"},
                        {"skill_id": "SKILL_INTELLIGENCE_EMOTIONNELLE", "label": "Intelligence émotionnelle", "level_hint": "Base→Intermédiaire"},
                        {"skill_id": "SKILL_INFLUENCE", "label": "Influence", "level_hint": "Base"}
                    ],
                    "next_tip": "Astuce : Dans un conflit, évite de prendre parti publiquement. Cherche plutôt à déplacer la conversation ou à calmer les émotions."
                },
                "next_quest_id": "Q004_CLIENT_FURIEUX"
            }
        ]
    }
}

# Quest 4: Client furieux
QUEST_004 = {
    "quest_id": "Q004_CLIENT_FURIEUX",
    "version": "1.0.0",
    "title": "Client furieux",
    "chapter": 1,
    "summary": "Un client important est mécontent d'un retard. Ton manager te demande de l'appeler immédiatement pour gérer la situation.",
    "quest_giver_npc_id": "NPC_LEA_COMMERCIAL",
    "primary_npc_ids": ["NPC_LEA_COMMERCIAL", "NPC_SARAH_MANAGER"],
    "location": {
        "map_id": "NOVA_FLOOR_01",
        "required_room_id": "open_space"
    },
    "availability": {
        "requires_quests_completed": ["Q003_CONFLIT_EQUIPE"],
        "requires_player_level_min": 2
    },
    "objectives": [
        {"id": "OBJ_1", "type": "GO_TO", "target": "open_space", "text": "Rends-toi à ton poste."},
        {"id": "OBJ_2", "type": "DIALOGUE", "target": "NPC_LEA_COMMERCIAL", "text": "Comprendre la situation client."},
        {"id": "OBJ_3", "type": "CHOICE", "target": "CLIENT_CALL", "text": "Répondre au client."},
        {"id": "OBJ_4", "type": "RESOLVE", "target": "SCENE_END", "text": "Clore l'appel."}
    ],
    "tags": ["client", "pressure", "communication", "reputation"],
    "recommended_stats": {"COMMUNICATION": 6, "RESILIENCE": 5},
    "state_machine": {
        "start_state": "S0_ENTER_ROOM",
        "states": [
            {
                "id": "S0_ENTER_ROOM",
                "type": "TRIGGER",
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S1_BRIEF"}]
            },
            {
                "id": "S1_BRIEF",
                "type": "DIALOGUE_SCENE",
                "participants": [
                    {"npc_id": "NPC_LEA_COMMERCIAL", "role": "informer"},
                    {"npc_id": "NPC_SARAH_MANAGER", "role": "manager"}
                ],
                "dialogue": [
                    {"speaker": "NPC_LEA_COMMERCIAL", "text": "Le client est furieux. Il parle de rupture de contrat. Il faut l'appeler maintenant.", "emote": "worried"},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Tu prends l'appel. Montre-moi que tu sais gérer la pression.", "emote": "serious"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S2_CLIENT_CALL"}]
            },
            {
                "id": "S2_CLIENT_CALL",
                "type": "DIALOGUE_SCENE",
                "participants": [
                    {"npc_id": "CLIENT", "role": "client"}
                ],
                "dialogue": [
                    {"speaker": "CLIENT", "text": "C'est inadmissible. Vous aviez promis vendredi. On a perdu du temps et de l'argent.", "emote": "angry"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S3_PLAYER_CHOICE"}]
            },
            {
                "id": "S3_PLAYER_CHOICE",
                "type": "CHOICE",
                "prompt": "Comment réponds-tu au client ?",
                "choices": [
                    {
                        "id": "C_A_DEFENSIVE",
                        "label": "« Le retard vient d'un imprévu technique indépendant de notre volonté. »",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "ANALYSE", "delta": 1},
                            {"type": "STAT_DELTA", "stat": "COMMUNICATION", "delta": -1},
                            {"type": "REPUTATION_DELTA", "metric": "PUBLIC_IMAGE", "delta": -3},
                            {"type": "STRESS_DELTA", "delta": 4},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_LEA_COMMERCIAL", "delta": -2}
                        ],
                        "next_state": "S4_OUTCOME_NEGATIVE",
                        "feedback": "Se justifier d'emblée met le client sur la défensive."
                    },
                    {
                        "id": "C_B_EMPATHY_SOLUTION",
                        "label": "« Je comprends votre frustration. Voilà ce que nous mettons en place pour corriger la situation immédiatement. »",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "COMMUNICATION", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "RELATIONNEL", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "RESILIENCE", "delta": 1},
                            {"type": "REPUTATION_DELTA", "metric": "PUBLIC_IMAGE", "delta": 3},
                            {"type": "STRESS_DELTA", "delta": -3},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_LEA_COMMERCIAL", "delta": 3}
                        ],
                        "next_state": "S4_OUTCOME_POSITIVE",
                        "feedback": "Reconnaître l'impact avant d'expliquer est une excellente approche."
                    }
                ]
            },
            {
                "id": "S4_OUTCOME_NEGATIVE",
                "type": "DIALOGUE_SCENE",
                "participants": [
                    {"npc_id": "CLIENT", "role": "client"},
                    {"npc_id": "NPC_SARAH_MANAGER", "role": "manager"}
                ],
                "dialogue": [
                    {"speaker": "CLIENT", "text": "Je ne veux pas d'excuses. Je veux des résultats.", "emote": "angry"},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Tu aurais dû reconnaître l'impact avant de te justifier.", "emote": "disappointed"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S5_RESOLUTION"}]
            },
            {
                "id": "S4_OUTCOME_POSITIVE",
                "type": "DIALOGUE_SCENE",
                "participants": [
                    {"npc_id": "CLIENT", "role": "client"},
                    {"npc_id": "NPC_SARAH_MANAGER", "role": "manager"}
                ],
                "dialogue": [
                    {"speaker": "CLIENT", "text": "Très bien. Tenez-moi informé avant 16h.", "emote": "neutral"},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Bonne gestion. Tu as gardé le client.", "emote": "pleased"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S5_RESOLUTION"}]
            },
            {
                "id": "S5_RESOLUTION",
                "type": "RESOLUTION",
                "rewards": {
                    "xp": 150,
                    "items": [
                        {
                            "item_id": "ITEM_CLIENT_GUIDE",
                            "qty": 1,
                            "name": "Guide relation client",
                            "description": "Un aide-mémoire pour gérer les clients difficiles."
                        }
                    ],
                    "badges": [
                        {
                            "badge_id": "BADGE_CLIENT_PRESSURE",
                            "name": "Sous pression client",
                            "description": "Tu as géré un client mécontent sous forte pression."
                        }
                    ]
                },
                "debrief": {
                    "headline": "Gérer un client en colère",
                    "skills_touched": [
                        {"skill_id": "COMMUNICATION"},
                        {"skill_id": "RELATIONNEL"},
                        {"skill_id": "RESILIENCE"}
                    ],
                    "next_tip": "En situation de crise, commence par reconnaître l'impact avant d'expliquer."
                },
                "next_quest_id": "Q005_PRIORITES_CONFLICTUELLES"
            }
        ]
    }
}

# Quest 5: Priorités conflictuelles
QUEST_005 = {
    "quest_id": "Q005_PRIORITES_CONFLICTUELLES",
    "version": "1.0.0",
    "title": "Priorités conflictuelles",
    "chapter": 1,
    "summary": "Deux responsables te demandent une tâche urgente en même temps. Tu dois arbitrer sans autorité formelle.",
    "quest_giver_npc_id": "NPC_SARAH_MANAGER",
    "primary_npc_ids": ["NPC_SARAH_MANAGER", "NPC_LEA_COMMERCIAL", "NPC_MARC_SENIOR"],
    "location": {
        "map_id": "NOVA_FLOOR_01",
        "required_room_id": "open_space"
    },
    "availability": {
        "requires_quests_completed": ["Q004_CLIENT_FURIEUX"],
        "requires_player_level_min": 2
    },
    "objectives": [
        {"id": "OBJ_1", "type": "EVENT", "target": "DOUBLE_REQUEST", "text": "Recevoir les deux demandes urgentes."},
        {"id": "OBJ_2", "type": "CHOICE", "target": "PRIORITY_DECISION", "text": "Décider comment gérer les priorités."},
        {"id": "OBJ_3", "type": "RESOLVE", "target": "SCENE_END", "text": "Assumer les conséquences."}
    ],
    "tags": ["priorisation", "pression", "influence", "organisation"],
    "recommended_stats": {"ORGANISATION": 6, "COMMUNICATION": 6, "RESILIENCE": 5},
    "state_machine": {
        "start_state": "S0_ENTER_ROOM",
        "states": [
            {
                "id": "S0_ENTER_ROOM",
                "type": "TRIGGER",
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S1_DOUBLE_REQUEST"}]
            },
            {
                "id": "S1_DOUBLE_REQUEST",
                "type": "DIALOGUE_SCENE",
                "participants": [
                    {"npc_id": "NPC_LEA_COMMERCIAL", "role": "requester1"},
                    {"npc_id": "NPC_MARC_SENIOR", "role": "requester2"},
                    {"npc_id": "NPC_SARAH_MANAGER", "role": "manager"}
                ],
                "dialogue": [
                    {"speaker": "NPC_LEA_COMMERCIAL", "text": "J'ai besoin du reporting client pour 14h. C'est critique.", "emote": "urgent"},
                    {"speaker": "NPC_MARC_SENIOR", "text": "Non, priorité au dossier interne. Le comité commence à 15h.", "emote": "serious"},
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Je compte sur toi pour gérer ça intelligemment.", "emote": "neutral"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S2_CHOICE"}]
            },
            {
                "id": "S2_CHOICE",
                "type": "CHOICE",
                "prompt": "Comment gères-tu la situation ?",
                "choices": [
                    {
                        "id": "C_A_CHOOSE_ONE",
                        "label": "Choisir une tâche et ignorer l'autre.",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "ORGANISATION", "delta": -1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_LEA_COMMERCIAL", "delta": -5},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_MARC_SENIOR", "delta": -5},
                            {"type": "REPUTATION_DELTA", "metric": "REPUTATION_INTERNAL", "delta": -3},
                            {"type": "STRESS_DELTA", "delta": 6}
                        ],
                        "next_state": "S3_OUTCOME_NEGATIVE",
                        "feedback": "Ignorer une demande crée des tensions inutiles."
                    },
                    {
                        "id": "C_B_NEGOTIATE_ALIGNMENT",
                        "label": "Réunir les deux et clarifier la vraie priorité ensemble.",
                        "conditions": [],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "COMMUNICATION", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "INFLUENCE", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "ORGANISATION", "delta": 1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_LEA_COMMERCIAL", "delta": 2},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_MARC_SENIOR", "delta": 2},
                            {"type": "REPUTATION_DELTA", "metric": "CREDIBILITY_MANAGERIAL", "delta": 2},
                            {"type": "STRESS_DELTA", "delta": -3}
                        ],
                        "next_state": "S3_OUTCOME_POSITIVE",
                        "feedback": "Réunir les décideurs permet de clarifier sans porter seul la responsabilité."
                    },
                    {
                        "id": "C_C_SPLIT_STRATEGY",
                        "label": "Découper le travail : livrer une version courte pour chacun.",
                        "conditions": [{"type": "STAT_MIN", "stat": "ORGANISATION", "value": 5}],
                        "effects": [
                            {"type": "STAT_DELTA", "stat": "ORGANISATION", "delta": 2},
                            {"type": "STAT_DELTA", "stat": "RESILIENCE", "delta": 1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_LEA_COMMERCIAL", "delta": 1},
                            {"type": "RELATION_DELTA", "npc_id": "NPC_MARC_SENIOR", "delta": 1},
                            {"type": "REPUTATION_DELTA", "metric": "REPUTATION_INTERNAL", "delta": 1},
                            {"type": "STRESS_DELTA", "delta": 2}
                        ],
                        "next_state": "S3_OUTCOME_NEUTRAL",
                        "feedback": "Solution pragmatique mais qui manque d'arbitrage clair."
                    }
                ]
            },
            {
                "id": "S3_OUTCOME_NEGATIVE",
                "type": "DIALOGUE_SCENE",
                "participants": [
                    {"npc_id": "NPC_SARAH_MANAGER", "role": "manager"}
                ],
                "dialogue": [
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Ignorer une demande n'est jamais une bonne stratégie.", "emote": "disappointed"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_RESOLUTION"}]
            },
            {
                "id": "S3_OUTCOME_POSITIVE",
                "type": "DIALOGUE_SCENE",
                "participants": [
                    {"npc_id": "NPC_SARAH_MANAGER", "role": "manager"}
                ],
                "dialogue": [
                    {"speaker": "NPC_SARAH_MANAGER", "text": "Bonne coordination. Tu as évité un conflit inutile.", "emote": "pleased"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_RESOLUTION"}]
            },
            {
                "id": "S3_OUTCOME_NEUTRAL",
                "type": "DIALOGUE_SCENE",
                "participants": [
                    {"npc_id": "NPC_MARC_SENIOR", "role": "senior"}
                ],
                "dialogue": [
                    {"speaker": "NPC_MARC_SENIOR", "text": "C'est correct… mais ça manque d'arbitrage clair.", "emote": "neutral"}
                ],
                "transitions": [{"condition": {"type": "ALWAYS"}, "to": "S4_RESOLUTION"}]
            },
            {
                "id": "S4_RESOLUTION",
                "type": "RESOLUTION",
                "rewards": {
                    "xp": 180,
                    "items": [
                        {
                            "item_id": "ITEM_PRIORITY_MATRIX",
                            "qty": 1,
                            "name": "Matrice de priorisation",
                            "description": "Un outil pour gérer les priorités conflictuelles."
                        }
                    ],
                    "badges": [
                        {
                            "badge_id": "BADGE_PRIORISATION",
                            "name": "Maître des priorités",
                            "description": "Tu as géré des priorités contradictoires sous pression."
                        }
                    ]
                },
                "debrief": {
                    "headline": "Gérer des priorités conflictuelles",
                    "skills_touched": [
                        {"skill_id": "ORGANISATION"},
                        {"skill_id": "COMMUNICATION"},
                        {"skill_id": "INFLUENCE"}
                    ],
                    "next_tip": "Quand deux urgences s'opposent, réunir les décideurs évite de porter seul la responsabilité."
                },
                "next_quest_id": "Q006_PRESENTATION_STRATEGIQUE"
            }
        ]
    }
}

# Populate ALL_QUESTS list
ALL_QUESTS = [QUEST_001, QUEST_002, QUEST_003, QUEST_004, QUEST_005]

# Helper to get quest by ID
def get_quest_by_id(quest_id: str):
    for quest in ALL_QUESTS:
        if quest["quest_id"] == quest_id:
            return quest
    return None

# ============== CHALLENGE DATA ==============

CHALLENGES_DATA = [
    {
        "challenge_id": "CH001_SPRINT_MANAGER",
        "title": "Sprint vers le Manager",
        "description": "Va voir Sarah (Manager) dans son bureau en moins de 8 secondes !",
        "type": "timer",  # timer, conversation
        "unlock_condition": {
            "quest_completed": "Q001_REUNION_TENDUE"
        },
        "requirements": {
            "time_limit_seconds": 8,
            "target_npc_id": "NPC_SARAH_MANAGER"
        },
        "rewards": {
            "xp": 100,
            "stats": {"influence": 5, "adaptabilite": 5}
        },
        "penalties": {
            "stats": {"influence": -5}
        }
    },
    {
        "challenge_id": "CH002_NEGOCIATION_PLV",
        "title": "Négociation PLV",
        "description": "Convaincs Antoine (Contrôle financier) d'investir dans la PLV. Tu dois lui envoyer au moins 3 messages et obtenir sa validation.",
        "type": "conversation",
        "unlock_condition": {
            "quest_completed": "Q002_DEADLINE_IMPOSSIBLE"
        },
        "requirements": {
            "target_npc_id": "NPC_ANTOINE_FINANCE",
            "min_messages": 3,
            "success_keyword": "je valide"
        },
        "rewards": {
            "xp": 100,
            "stats": {"resilience": 5, "leadership": 5, "relationnel": 5}
        },
        "penalties": {
            "stats": {"leadership": -5, "communication": -5, "influence": -5}
        }
    }
]

def get_challenge_by_id(challenge_id: str):
    for challenge in CHALLENGES_DATA:
        if challenge["challenge_id"] == challenge_id:
            return challenge
    return None

# ============== HELPER FUNCTIONS ==============

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Token invalide")
        user = await db.users.find_one({"_id": user_id})
        if user is None:
            raise HTTPException(status_code=401, detail="Utilisateur non trouvé")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expiré")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token invalide")

def calculate_relationship_score(trust: int, respect: int, affinity: int, hidden_grudge: int) -> int:
    """Calculate relationship score using the formula from the game design"""
    score = (trust * 0.35) + (respect * 0.30) + (affinity * 0.25) - (hidden_grudge * 0.40)
    return max(-100, min(100, int(score)))

def get_xp_for_level(level: int) -> int:
    """Calculate XP needed for next level"""
    return 100 + (level - 1) * 50

# ============== AUTH ENDPOINTS ==============

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Cet email est déjà utilisé")
    
    existing_username = await db.users.find_one({"username": user_data.username})
    if existing_username:
        raise HTTPException(status_code=400, detail="Ce nom d'utilisateur est déjà pris")
    
    # Create user
    user_id = str(uuid.uuid4())
    role = user_data.role if user_data.role in ["collaborateur", "rh"] else "collaborateur"
    user = {
        "_id": user_id,
        "email": user_data.email,
        "username": user_data.username,
        "password_hash": hash_password(user_data.password),
        "role": role,
        "created_at": datetime.utcnow()
    }
    await db.users.insert_one(user)
    
    # Create player profile only for collaborateurs (not for RH)
    if role == "collaborateur":
        relationships = []
        for npc in NPCS:
            relationships.append({
                "npc_id": npc["npc_id"],
                "relationship_score": 0,
                "trust": 50,
                "respect": 50,
                "affinity": 50,
                "hidden_grudge": 0,
                "interaction_count": 0,
                "last_interaction": None
            })
        
        player_id = str(uuid.uuid4())
        player = {
            "_id": player_id,
            "user_id": user_id,
            "avatar_name": user_data.username,
            "selected_avatar": user_data.selected_avatar,
            "level": 1,
            "xp": 0,
            "xp_to_next_level": 100,
            "global_xp": 0,
            "promotion_score": 0,
            "total_npc_messages": 0,
            "stats": {
                "communication": 5,
                "leadership": 5,
                "resilience": 5,
                "influence": 5,
                "organisation": 5,
                "relationnel": 5,
                "analyse": 5,
                "adaptabilite": 5
            },
            "reputation": {
                "reputation_internal": 50,
                "credibility_managerial": 50,
                "trust_social": 50
            },
            "stress": 20,
            "stress_history": [],
            "career_level": "COLLABORATEUR",
            "talents": [],
            "inventory": [],
            "badges": [],
            "current_day": 1,
            "current_chapter": 1,
            "relationships": relationships,
            "quest_progress": [],
            "challenge_progress": [],
            "rh_id": None,  # ID of the RH tracking this player
            "last_login": datetime.utcnow(),
            "login_streak": 1,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        await db.players.insert_one(player)
    
    # Create token
    token = create_access_token({"sub": user_id})
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            username=user_data.username,
            role=role,
            created_at=user["created_at"]
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    
    token = create_access_token({"sub": user["_id"]})
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["_id"],
            email=user["email"],
            username=user["username"],
            role=user.get("role", "collaborateur"),
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["_id"],
        email=current_user["email"],
        username=current_user["username"],
        role=current_user.get("role", "collaborateur"),
        created_at=current_user["created_at"]
    )

# ============== SOFT SKILLS QUIZ ENDPOINTS ==============

class QuizSubmission(BaseModel):
    answers: Dict[str, str]  # e.g., {"Q1": "A", "Q2": "B", ...}

@api_router.get("/quiz")
async def get_quiz():
    """Get the soft skills quiz questions"""
    return {
        "quiz_id": SOFT_SKILLS_QUIZ["quiz_id"],
        "title": SOFT_SKILLS_QUIZ["title"],
        "description": SOFT_SKILLS_QUIZ["description"],
        "questions": [
            {
                "id": q["id"],
                "text": q["text"],
                "choices": [{"id": c["id"], "text": c["text"]} for c in q["choices"]]
            }
            for q in SOFT_SKILLS_QUIZ["questions"]
        ],
        "total_questions": len(SOFT_SKILLS_QUIZ["questions"])
    }

@api_router.post("/quiz/submit")
async def submit_quiz(submission: QuizSubmission, current_user: dict = Depends(get_current_user)):
    """Submit quiz answers and calculate skill scores"""
    
    # Calculate scores from answers
    skill_scores = {
        "communication": 0,
        "leadership": 0,
        "resilience": 0,
        "influence": 0,
        "organisation": 0,
        "relationnel": 0,
        "analyse": 0,
        "adaptabilite": 0
    }
    
    for question in SOFT_SKILLS_QUIZ["questions"]:
        question_id = question["id"]
        if question_id in submission.answers:
            answer_id = submission.answers[question_id]
            for choice in question["choices"]:
                if choice["id"] == answer_id:
                    for skill, points in choice["skills"].items():
                        skill_scores[skill] += points
                    break
    
    # Get interpretation for each skill
    def get_interpretation(score):
        if score >= 18:
            return {"level": "Dominante", "emoji": "⭐"}
        elif score >= 14:
            return {"level": "Forte", "emoji": "🟢"}
        elif score >= 8:
            return {"level": "Fonctionnelle", "emoji": "🟡"}
        else:
            return {"level": "À développer", "emoji": "🔴"}
    
    results = {
        skill: {
            "score": score,
            **get_interpretation(score)
        }
        for skill, score in skill_scores.items()
    }
    
    # Update player stats (add quiz scores to existing stats)
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if player:
        current_stats = player.get("stats", {})
        new_stats = {
            "communication": current_stats.get("communication", 5) + skill_scores["communication"],
            "leadership": current_stats.get("leadership", 5) + skill_scores["leadership"],
            "resilience": current_stats.get("resilience", 5) + skill_scores["resilience"],
            "influence": current_stats.get("influence", 5) + skill_scores["influence"],
            "organisation": current_stats.get("organisation", 5) + skill_scores["organisation"],
            "relationnel": current_stats.get("relationnel", 5) + skill_scores["relationnel"],
            "analyse": current_stats.get("analyse", 5) + skill_scores["analyse"],
            "adaptabilite": current_stats.get("adaptabilite", 5) + skill_scores["adaptabilite"]
        }
        
        await db.players.update_one(
            {"user_id": current_user["_id"]},
            {
                "$set": {
                    "stats": new_stats,
                    "quiz_completed": True,
                    "quiz_results": results,
                    "updated_at": datetime.utcnow()
                }
            }
        )
    
    # Find top 3 skills
    sorted_skills = sorted(skill_scores.items(), key=lambda x: x[1], reverse=True)
    top_skills = sorted_skills[:3]
    
    return {
        "message": "Quiz terminé !",
        "results": results,
        "top_skills": [
            {"skill": skill, "score": score, **get_interpretation(score)}
            for skill, score in top_skills
        ],
        "skill_scores": skill_scores
    }

@api_router.post("/quiz/skip")
async def skip_quiz(current_user: dict = Depends(get_current_user)):
    """Mark quiz as skipped"""
    await db.players.update_one(
        {"user_id": current_user["_id"]},
        {
            "$set": {
                "quiz_skipped": True,
                "updated_at": datetime.utcnow()
            }
        }
    )
    return {"message": "Quiz passé"}

# ============== PLAYER ENDPOINTS ==============

@api_router.post("/player/create")
async def create_player(player_data: PlayerCreate, current_user: dict = Depends(get_current_user)):
    # Check if player already exists
    existing = await db.players.find_one({"user_id": current_user["_id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Un personnage existe déjà pour cet utilisateur")
    
    # Initialize relationships with all NPCs
    relationships = []
    for npc in NPCS:
        relationships.append({
            "npc_id": npc["npc_id"],
            "relationship_score": 0,
            "trust": 50,
            "respect": 50,
            "affinity": 50,
            "hidden_grudge": 0,
            "interaction_count": 0,
            "last_interaction": None
        })
    
    player_id = str(uuid.uuid4())
    player = {
        "_id": player_id,
        "user_id": current_user["_id"],
        "avatar_name": player_data.avatar_name,
        "level": 1,
        "xp": 0,
        "xp_to_next_level": 100,
        "global_xp": 0,
        "promotion_score": 0,  # Career progression points
        "total_npc_messages": 0,  # For chat progression tracking
        "stats": {
            "communication": 5,
            "leadership": 5,
            "resilience": 5,
            "influence": 5,
            "organisation": 5,
            "relationnel": 5,
            "analyse": 5,
            "adaptabilite": 5
        },
        "reputation": {
            "reputation_internal": 50,
            "credibility_managerial": 50,
            "trust_social": 50
        },
        "stress": 20,
        "stress_history": [],
        "career_level": "COLLABORATEUR",
        "talents": [],
        "inventory": [],
        "badges": [],
        "current_day": 1,
        "current_chapter": 1,
        "relationships": relationships,
        "quest_progress": [],
        "challenge_progress": [],
        "last_login": datetime.utcnow(),
        "login_streak": 1,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    await db.players.insert_one(player)
    player["id"] = player.pop("_id")
    return player

@api_router.get("/player")
async def get_player(current_user: dict = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Aucun personnage trouvé")
    
    # Clean up duplicate items and badges
    inventory = player.get("inventory", [])
    badges = player.get("badges", [])
    
    # Deduplicate inventory by item_id
    seen_items = set()
    unique_inventory = []
    for item in inventory:
        item_id = item.get("item_id")
        if item_id and item_id not in seen_items:
            unique_inventory.append(item)
            seen_items.add(item_id)
    
    # Deduplicate badges by badge_id
    seen_badges = set()
    unique_badges = []
    for badge in badges:
        badge_id = badge.get("badge_id")
        if badge_id and badge_id not in seen_badges:
            unique_badges.append(badge)
            seen_badges.add(badge_id)
    
    # Update if duplicates were found
    if len(unique_inventory) != len(inventory) or len(unique_badges) != len(badges):
        await db.players.update_one(
            {"_id": player["_id"]},
            {"$set": {"inventory": unique_inventory, "badges": unique_badges}}
        )
        player["inventory"] = unique_inventory
        player["badges"] = unique_badges
    
    # Convert _id to id and ensure JSON serializable
    player["id"] = str(player.pop("_id"))
    
    # Convert datetime fields to ISO strings
    if player.get("created_at"):
        player["created_at"] = player["created_at"].isoformat() if hasattr(player["created_at"], 'isoformat') else str(player["created_at"])
    if player.get("updated_at"):
        player["updated_at"] = player["updated_at"].isoformat() if hasattr(player["updated_at"], 'isoformat') else str(player["updated_at"])
    
    # Clean relationships - ensure last_interaction is serializable
    if player.get("relationships"):
        for rel in player["relationships"]:
            if rel.get("last_interaction") and hasattr(rel["last_interaction"], 'isoformat'):
                rel["last_interaction"] = rel["last_interaction"].isoformat()
    
    # Clean quest_progress - ensure dates are serializable
    if player.get("quest_progress"):
        for qp in player["quest_progress"]:
            if qp.get("completed_at") and hasattr(qp["completed_at"], 'isoformat'):
                qp["completed_at"] = qp["completed_at"].isoformat()
    
    return player

@api_router.put("/player/stats")
async def update_player_stats(stats_update: Dict[str, int], current_user: dict = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Aucun personnage trouvé")
    
    # Update stats
    current_stats = player["stats"]
    for stat, delta in stats_update.items():
        stat_lower = stat.lower()
        if stat_lower in current_stats:
            current_stats[stat_lower] = max(0, min(100, current_stats[stat_lower] + delta))
    
    await db.players.update_one(
        {"_id": player["_id"]},
        {"$set": {"stats": current_stats, "updated_at": datetime.utcnow()}}
    )
    
    return {"message": "Stats mises à jour", "stats": current_stats}

class AvatarUpdate(BaseModel):
    avatar_url: str

@api_router.put("/player/avatar")
async def update_player_avatar(avatar_update: AvatarUpdate, current_user: dict = Depends(get_current_user)):
    """Update player avatar URL"""
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Aucun personnage trouvé")
    
    await db.players.update_one(
        {"_id": player["_id"]},
        {"$set": {"avatar_url": avatar_update.avatar_url, "updated_at": datetime.utcnow()}}
    )
    
    return {"message": "Avatar mis à jour", "avatar_url": avatar_update.avatar_url}

@api_router.post("/player/check-welcome-back")
async def check_welcome_back(current_user: dict = Depends(get_current_user)):
    """
    Check if player is returning after being away.
    Awards +5 resilience points if they've been away for more than 1 hour.
    """
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Aucun personnage trouvé")
    
    last_login = player.get("last_login")
    now = datetime.utcnow()
    
    # Check if this is a returning player (away for more than 1 hour)
    is_returning = False
    bonus_awarded = False
    hours_away = 0
    
    if last_login:
        # Handle both datetime objects and ISO strings
        if isinstance(last_login, str):
            last_login = datetime.fromisoformat(last_login.replace('Z', '+00:00').replace('+00:00', ''))
        
        time_diff = now - last_login
        hours_away = time_diff.total_seconds() / 3600
        
        # If away for more than 1 hour, give welcome back bonus
        if hours_away >= 1:
            is_returning = True
            bonus_awarded = True
            
            # Award +5 resilience points
            current_resilience = player.get("stats", {}).get("resilience", 5)
            new_resilience = min(100, current_resilience + 5)  # Cap at 100
            
            await db.players.update_one(
                {"_id": player["_id"]},
                {
                    "$set": {
                        "stats.resilience": new_resilience,
                        "last_login": now,
                        "updated_at": now
                    },
                    "$inc": {"login_streak": 1}
                }
            )
            
            logger.info(f"Welcome back bonus: +5 resilience for player {player['_id']}")
        else:
            # Just update last login without bonus
            await db.players.update_one(
                {"_id": player["_id"]},
                {"$set": {"last_login": now, "updated_at": now}}
            )
    else:
        # First login tracking - just set last_login
        await db.players.update_one(
            {"_id": player["_id"]},
            {"$set": {"last_login": now, "login_streak": 1, "updated_at": now}}
        )
    
    return {
        "is_returning": is_returning,
        "bonus_awarded": bonus_awarded,
        "bonus_type": "resilience" if bonus_awarded else None,
        "bonus_amount": 5 if bonus_awarded else 0,
        "hours_away": round(hours_away, 1),
        "login_streak": player.get("login_streak", 1) + (1 if is_returning else 0)
    }

# ============== NPC ENDPOINTS ==============

@api_router.get("/npcs")
async def get_npcs():
    return NPCS

@api_router.get("/npcs/{npc_id}")
async def get_npc(npc_id: str):
    for npc in NPCS:
        if npc["npc_id"] == npc_id:
            return npc
    raise HTTPException(status_code=404, detail="NPC non trouvé")

@api_router.get("/player/relationships")
async def get_player_relationships(current_user: dict = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Aucun personnage trouvé")
    return player.get("relationships", [])

@api_router.put("/player/relationship/{npc_id}")
async def update_relationship(npc_id: str, delta: int, current_user: dict = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Aucun personnage trouvé")
    
    relationships = player.get("relationships", [])
    for rel in relationships:
        if rel["npc_id"] == npc_id:
            rel["relationship_score"] = max(-100, min(100, rel["relationship_score"] + delta))
            rel["interaction_count"] += 1
            rel["last_interaction"] = datetime.utcnow()
            break
    
    await db.players.update_one(
        {"_id": player["_id"]},
        {"$set": {"relationships": relationships, "updated_at": datetime.utcnow()}}
    )
    
    return {"message": "Relation mise à jour", "relationships": relationships}

# ============== QUEST ENDPOINTS ==============

@api_router.get("/quests")
async def get_available_quests(current_user: dict = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Aucun personnage trouvé")
    
    # Return all quests
    return ALL_QUESTS

@api_router.get("/quests/{quest_id}")
async def get_quest(quest_id: str):
    quest = get_quest_by_id(quest_id)
    if quest:
        return quest
    raise HTTPException(status_code=404, detail="Quête non trouvée")

@api_router.post("/quests/{quest_id}/start")
async def start_quest(quest_id: str, current_user: dict = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Aucun personnage trouvé")
    
    quest_progress = player.get("quest_progress", [])
    
    # Check if quest already started
    for qp in quest_progress:
        if qp["quest_id"] == quest_id:
            if qp["status"] == "completed":
                raise HTTPException(status_code=400, detail="Cette quête est déjà terminée")
            return {"message": "Quête déjà en cours", "progress": qp}
    
    # Start new quest
    new_progress = {
        "quest_id": quest_id,
        "status": "in_progress",
        "current_state": "S0_ENTER_ROOM",
        "choices_made": [],
        "started_at": datetime.utcnow(),
        "completed_at": None
    }
    quest_progress.append(new_progress)
    
    await db.players.update_one(
        {"_id": player["_id"]},
        {"$set": {"quest_progress": quest_progress, "updated_at": datetime.utcnow()}}
    )
    
    return {"message": "Quête démarrée", "progress": new_progress}

@api_router.post("/quests/{quest_id}/choice")
async def apply_choice(quest_id: str, request: ApplyChoiceRequest, current_user: dict = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Aucun personnage trouvé")
    
    # Apply effects
    stats = player["stats"]
    reputation = player["reputation"]
    stress = player["stress"]
    relationships = player["relationships"]
    
    for effect in request.effects:
        effect_type = effect.get("type")
        
        if effect_type == "STAT_DELTA":
            stat = effect.get("stat", "").lower()
            delta = effect.get("delta", 0)
            if stat in stats:
                stats[stat] = max(0, min(100, stats[stat] + delta))
        
        elif effect_type == "REPUTATION_DELTA":
            metric = effect.get("metric", "").lower()
            delta = effect.get("delta", 0)
            if metric in reputation:
                reputation[metric] = max(0, min(100, reputation[metric] + delta))
        
        elif effect_type == "STRESS_DELTA":
            delta = effect.get("delta", 0)
            stress = max(0, min(100, stress + delta))
        
        elif effect_type == "RELATION_DELTA":
            npc_id = effect.get("npc_id")
            delta = effect.get("delta", 0)
            for rel in relationships:
                if rel["npc_id"] == npc_id:
                    rel["relationship_score"] = max(-100, min(100, rel["relationship_score"] + delta))
                    rel["interaction_count"] += 1
                    rel["last_interaction"] = datetime.utcnow()
                    break
    
    # Update quest progress
    quest_progress = player.get("quest_progress", [])
    for qp in quest_progress:
        if qp["quest_id"] == quest_id:
            qp["choices_made"].append(request.choice_id)
            break
    
    await db.players.update_one(
        {"_id": player["_id"]},
        {"$set": {
            "stats": stats,
            "reputation": reputation,
            "stress": stress,
            "relationships": relationships,
            "quest_progress": quest_progress,
            "updated_at": datetime.utcnow()
        }}
    )
    
    return {
        "message": "Choix appliqué",
        "stats": stats,
        "reputation": reputation,
        "stress": stress
    }

@api_router.post("/quests/{quest_id}/complete")
async def complete_quest(quest_id: str, current_user: dict = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Aucun personnage trouvé")
    
    quest = get_quest_by_id(quest_id)
    if not quest:
        raise HTTPException(status_code=404, detail="Quête non trouvée")
    
    # Get rewards
    resolution_state = None
    for state in quest["state_machine"]["states"]:
        if state["type"] == "RESOLUTION":
            resolution_state = state
            break
    
    if not resolution_state:
        raise HTTPException(status_code=400, detail="Quête mal configurée")
    
    rewards = resolution_state.get("rewards", {})
    xp_gain = rewards.get("xp", 0)
    items = rewards.get("items", [])
    badges = rewards.get("badges", [])
    
    # Update player
    new_xp = player["xp"] + xp_gain
    new_level = player["level"]
    old_level = player["level"]
    xp_to_next = player["xp_to_next_level"]
    
    # Level up check
    while new_xp >= xp_to_next:
        new_xp -= xp_to_next
        new_level += 1
        xp_to_next = get_xp_for_level(new_level)
    
    level_up = new_level > old_level
    
    # Update inventory and badges (avoid duplicates)
    inventory = player.get("inventory", [])
    player_badges = player.get("badges", [])
    
    # Get existing item IDs and badge IDs
    existing_item_ids = {item.get("item_id") for item in inventory}
    existing_badge_ids = {badge.get("badge_id") for badge in player_badges}
    
    for item in items:
        if item.get("item_id") not in existing_item_ids:
            inventory.append(item)
            existing_item_ids.add(item.get("item_id"))
    
    # Enrich badges with quest information (avoid duplicates)
    for badge in badges:
        if badge.get("badge_id") not in existing_badge_ids:
            enriched_badge = {
                **badge,
                "quest_id": quest_id,
                "quest_title": quest.get("title", ""),
                "xp_earned": xp_gain,
                "skills_touched": quest.get("skills_touched", []),
                "obtained_at": datetime.utcnow().isoformat(),
                "next_tip": resolution_state.get("debrief_tips", [None])[0] if resolution_state.get("debrief_tips") else None
            }
            player_badges.append(enriched_badge)
            existing_badge_ids.add(badge.get("badge_id"))
    
    # Update quest progress with completion result
    quest_progress = player.get("quest_progress", [])
    level_up = new_level > player["level"]
    
    for qp in quest_progress:
        if qp["quest_id"] == quest_id:
            qp["status"] = "completed"
            qp["completed_at"] = datetime.utcnow().isoformat()
            # Store completion result for later display
            qp["completion_result"] = {
                "xp_gained": xp_gain,
                "level_up": level_up,
                "new_level": new_level if level_up else None,
                "skills_touched": quest.get("skills_touched", []),
                "badge_name": quest.get("badge_name", ""),
                "debrief_message": resolution_state.get("debrief_message", ""),
                "debrief_tips": resolution_state.get("debrief_tips", []),
                "items_received": items,
                "badges_received": badges,
            }
            break
    
    await db.players.update_one(
        {"_id": player["_id"]},
        {"$set": {
            "xp": new_xp,
            "level": new_level,
            "xp_to_next_level": xp_to_next,
            "inventory": inventory,
            "badges": player_badges,
            "quest_progress": quest_progress,
            "updated_at": datetime.utcnow()
        }}
    )
    
    return {
        "message": "Quête terminée !",
        "xp_gained": xp_gain,
        "new_xp": new_xp,
        "level": new_level,
        "level_up": level_up,
        "items_received": items,
        "badges_received": badges,
        "debrief": resolution_state.get("debrief", {}),
        "feedback": resolution_state.get("feedback", "")
    }

# ============== PLAYER AVATAR SELECTION ==============

class AvatarSelection(BaseModel):
    selected_avatar: str

@api_router.put("/player/avatar-selection")
async def update_player_avatar(data: AvatarSelection, current_user: dict = Depends(get_current_user)):
    valid_avatars = ['homme_1', 'homme_2', 'homme_3', 'homme_4', 'femme_1', 'femme_2', 'femme_3', 'femme_4']
    
    if data.selected_avatar not in valid_avatars:
        raise HTTPException(status_code=400, detail="Avatar invalide")
    
    result = await db.players.update_one(
        {"user_id": current_user["_id"]},
        {"$set": {"selected_avatar": data.selected_avatar}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Joueur non trouvé")
    
    return {"message": "Avatar mis à jour", "selected_avatar": data.selected_avatar}

# ============== CHALLENGE ENDPOINTS ==============

@api_router.get("/challenges")
async def get_challenges(current_user: dict = Depends(get_current_user)):
    """Get all challenges with player progress"""
    player = await db.players.find_one({"user_id": current_user["_id"]}, {"_id": 0})
    if not player:
        raise HTTPException(status_code=404, detail="Joueur non trouvé")
    
    # Get completed quests
    completed_quests = [qp["quest_id"] for qp in player.get("quest_progress", []) if qp["status"] == "completed"]
    
    # Get challenge progress
    challenge_progress = {cp["challenge_id"]: cp for cp in player.get("challenge_progress", [])}
    
    challenges_with_status = []
    for challenge in CHALLENGES_DATA:
        ch_id = challenge["challenge_id"]
        progress = challenge_progress.get(ch_id, {})
        
        # Determine status
        if progress.get("status") in ["completed", "failed"]:
            status = progress["status"]
        elif challenge["unlock_condition"]["quest_completed"] in completed_quests:
            status = progress.get("status", "available")
        else:
            status = "locked"
        
        challenges_with_status.append({
            **challenge,
            "status": status,
            "progress": progress
        })
    
    return challenges_with_status

@api_router.post("/challenges/{challenge_id}/start")
async def start_challenge(challenge_id: str, current_user: dict = Depends(get_current_user)):
    """Start a challenge"""
    challenge = get_challenge_by_id(challenge_id)
    if not challenge:
        raise HTTPException(status_code=404, detail="Défi non trouvé")
    
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Joueur non trouvé")
    
    # Check if quest is completed
    completed_quests = [qp["quest_id"] for qp in player.get("quest_progress", []) if qp["status"] == "completed"]
    if challenge["unlock_condition"]["quest_completed"] not in completed_quests:
        raise HTTPException(status_code=400, detail="Défi non débloqué")
    
    # Check if already completed or failed
    for cp in player.get("challenge_progress", []):
        if cp["challenge_id"] == challenge_id and cp["status"] in ["completed", "failed"]:
            raise HTTPException(status_code=400, detail="Défi déjà terminé")
    
    # Update challenge progress
    await db.players.update_one(
        {"user_id": current_user["_id"]},
        {
            "$pull": {"challenge_progress": {"challenge_id": challenge_id}},
        }
    )
    await db.players.update_one(
        {"user_id": current_user["_id"]},
        {
            "$push": {
                "challenge_progress": {
                    "challenge_id": challenge_id,
                    "status": "in_progress",
                    "started_at": datetime.utcnow().isoformat(),
                    "messages_sent": 0
                }
            }
        }
    )
    
    return {"message": "Défi commencé", "challenge": challenge}

@api_router.post("/challenges/{challenge_id}/complete")
async def complete_challenge(challenge_id: str, current_user: dict = Depends(get_current_user)):
    """Complete a challenge successfully"""
    challenge = get_challenge_by_id(challenge_id)
    if not challenge:
        raise HTTPException(status_code=404, detail="Défi non trouvé")
    
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Joueur non trouvé")
    
    # Apply rewards
    rewards = challenge["rewards"]
    xp_gain = rewards.get("xp", 0)
    stats_gain = rewards.get("stats", {})
    
    # PROGRESSION MECHANIC: +5 promotion points for successful challenge
    promotion_points_gain = 5
    
    # Build update
    update = {
        "$inc": {"xp": xp_gain, "promotion_score": promotion_points_gain},
        "$set": {}
    }
    
    for stat, value in stats_gain.items():
        update["$inc"][f"stats.{stat}"] = value
    
    # Update challenge progress
    for i, cp in enumerate(player.get("challenge_progress", [])):
        if cp["challenge_id"] == challenge_id:
            update["$set"][f"challenge_progress.{i}.status"] = "completed"
            update["$set"][f"challenge_progress.{i}.completed_at"] = datetime.utcnow().isoformat()
            break
    else:
        # Challenge wasn't started, add it as completed
        if "$push" not in update:
            update["$push"] = {}
        update["$push"]["challenge_progress"] = {
            "challenge_id": challenge_id,
            "status": "completed",
            "started_at": datetime.utcnow().isoformat(),
            "completed_at": datetime.utcnow().isoformat(),
            "messages_sent": 0
        }
    
    await db.players.update_one({"user_id": current_user["_id"]}, update)
    
    logger.info(f"Challenge completed: {challenge_id}, +{promotion_points_gain} promotion points")
    
    return {
        "message": "Défi réussi !",
        "xp_gained": xp_gain,
        "stats_gained": stats_gain,
        "promotion_points_gained": promotion_points_gain
    }

@api_router.post("/challenges/{challenge_id}/fail")
async def fail_challenge(challenge_id: str, current_user: dict = Depends(get_current_user)):
    """Fail a challenge"""
    challenge = get_challenge_by_id(challenge_id)
    if not challenge:
        raise HTTPException(status_code=404, detail="Défi non trouvé")
    
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Joueur non trouvé")
    
    # Apply penalties
    penalties = challenge.get("penalties", {})
    stats_penalty = penalties.get("stats", {})
    
    # PROGRESSION MECHANIC: -2 promotion points for failed challenge
    promotion_points_loss = -2
    
    # Build update
    update = {"$inc": {"promotion_score": promotion_points_loss}, "$set": {}}
    
    for stat, value in stats_penalty.items():
        update["$inc"][f"stats.{stat}"] = value
    
    # Update challenge progress
    for i, cp in enumerate(player.get("challenge_progress", [])):
        if cp["challenge_id"] == challenge_id:
            update["$set"][f"challenge_progress.{i}.status"] = "failed"
            update["$set"][f"challenge_progress.{i}.completed_at"] = datetime.utcnow().isoformat()
            break
    else:
        if "$push" not in update:
            update["$push"] = {}
        update["$push"]["challenge_progress"] = {
            "challenge_id": challenge_id,
            "status": "failed",
            "started_at": datetime.utcnow().isoformat(),
            "completed_at": datetime.utcnow().isoformat(),
            "messages_sent": 0
        }
    
    if not update["$set"]:
        del update["$set"]
    
    await db.players.update_one({"user_id": current_user["_id"]}, update)
    
    logger.info(f"Challenge failed: {challenge_id}, {promotion_points_loss} promotion points")
    
    return {
        "message": "Défi échoué",
        "stats_lost": stats_penalty,
        "promotion_points_lost": abs(promotion_points_loss)
    }

@api_router.post("/challenges/{challenge_id}/message")
async def track_challenge_message(challenge_id: str, current_user: dict = Depends(get_current_user)):
    """Track a message sent for a conversation challenge"""
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Joueur non trouvé")
    
    # Find and update message count
    for i, cp in enumerate(player.get("challenge_progress", [])):
        if cp["challenge_id"] == challenge_id and cp["status"] == "in_progress":
            await db.players.update_one(
                {"user_id": current_user["_id"]},
                {"$inc": {f"challenge_progress.{i}.messages_sent": 1}}
            )
            return {"messages_sent": cp.get("messages_sent", 0) + 1}
    
    return {"messages_sent": 0}

# ============== SAVE/LOAD ENDPOINTS ==============

@api_router.post("/save")
async def save_game(current_user: dict = Depends(get_current_user)):
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Aucun personnage trouvé")
    
    player_copy = dict(player)
    player_copy["id"] = str(player_copy.pop("_id"))
    
    save_id = str(uuid.uuid4())
    save = {
        "_id": save_id,
        "user_id": current_user["_id"],
        "player_profile": player_copy,
        "saved_at": datetime.utcnow()
    }
    
    # Upsert save (one save per user)
    await db.saves.update_one(
        {"user_id": current_user["_id"]},
        {"$set": save},
        upsert=True
    )
    
    return {"message": "Partie sauvegardée", "saved_at": save["saved_at"]}

@api_router.get("/save")
async def load_game(current_user: dict = Depends(get_current_user)):
    save = await db.saves.find_one({"user_id": current_user["_id"]})
    if not save:
        raise HTTPException(status_code=404, detail="Aucune sauvegarde trouvée")
    
    save["id"] = str(save.pop("_id"))
    return save

# ============== NPC CHAT ENDPOINT ==============

@api_router.post("/npc/chat")
async def chat_with_npc(request: NPCChatRequest, current_user: dict = Depends(get_current_user)):
    """Chat with an NPC using AI-powered conversation"""
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    # Find the NPC
    npc = None
    for n in NPCS:
        if n["npc_id"] == request.npc_id:
            npc = n
            break
    
    if not npc:
        raise HTTPException(status_code=404, detail="NPC non trouvé")
    
    # Get player data for context
    player = await db.players.find_one({"user_id": current_user["_id"]})
    player_name = player.get("avatar_name", "le joueur") if player else "le joueur"
    
    # Check if there's an active conversation challenge with this NPC
    active_challenge = None
    challenge_context = ""
    current_msgs = 0
    max_messages = 15  # Max messages before challenge fails
    challenge_failed = False
    
    if player and "challenge_progress" in player:
        for i, cp in enumerate(player["challenge_progress"]):
            # Check for active challenges (status can be "active" or "in_progress")
            if cp.get("status") in ["active", "in_progress"]:
                challenge = get_challenge_by_id(cp["challenge_id"])
                if challenge and challenge.get("type") == "conversation":
                    if challenge["requirements"].get("target_npc_id") == request.npc_id:
                        active_challenge = challenge
                        # Get current message count BEFORE incrementing
                        current_msgs = cp.get("messages_sent", 0) + 1  # +1 for this message
                        
                        # Check if max messages reached - fail the challenge
                        if current_msgs >= max_messages:
                            challenge_failed = True
                            # Mark challenge as failed in DB
                            await db.players.update_one(
                                {"user_id": current_user["_id"], "challenge_progress.challenge_id": cp["challenge_id"]},
                                {"$set": {"challenge_progress.$.status": "failed"}}
                            )
                            # Apply penalty
                            penalty = challenge.get("penalty", {})
                            if penalty:
                                penalty_stats = penalty.get("stats", {})
                                update_ops = {}
                                for stat, value in penalty_stats.items():
                                    update_ops[f"stats.{stat}"] = value
                                if update_ops:
                                    await db.players.update_one(
                                        {"user_id": current_user["_id"]},
                                        {"$inc": update_ops}
                                    )
                            print(f"CHALLENGE FAILED: {challenge['challenge_id']} after {current_msgs} messages")
                        else:
                            # Increment message count in DB
                            await db.players.update_one(
                                {"user_id": current_user["_id"], "challenge_progress.challenge_id": cp["challenge_id"]},
                                {"$inc": {"challenge_progress.$.messages_sent": 1}}
                            )
                            print(f"CHALLENGE DETECTED: {challenge['challenge_id']}, msgs={current_msgs}/{max_messages}")
                        break
    
    # If challenge failed, return early with failure message
    if challenge_failed:
        return {
            "response": "Écoute, j'ai été patient mais là je n'ai plus le temps. On en reparlera une autre fois, j'ai des chiffres urgents à traiter.",
            "npc_id": request.npc_id,
            "challenge_completed": False,
            "challenge_failed": True
        }
    
    # If there's an active challenge, add context for the NPC
    if active_challenge:
        min_messages = active_challenge["requirements"].get("min_messages", 3)
        success_keyword = active_challenge["requirements"].get("success_keyword", "je valide")
        
        logger.info(f"Challenge active: messages={current_msgs}/{min_messages}")
        
        # Give NPC context about the negotiation, but let them decide naturally
        challenge_context = f"""

CONTEXTE - NÉGOCIATION EN COURS:
Le joueur essaie de te convaincre d'approuver un projet PLV/marketing.
Tu es le responsable financier, donc tu dois être prudent avec les budgets.

COMPORTEMENT NATUREL:
- Pose des questions sur le ROI, le budget, les risques
- Si les arguments du joueur sont convaincants et bien structurés, tu peux accepter
- Si tu décides d'accepter, utilise les mots "je valide" dans ta réponse
- Tu n'es PAS obligé d'accepter si les arguments ne te convainquent pas
- Reste cohérent avec ton personnage de contrôleur financier rigoureux

Messages échangés jusqu'ici: {current_msgs}"""
    
    # Get relationship data
    relationship = None
    if player and "relationships" in player:
        for rel in player["relationships"]:
            if rel["npc_id"] == request.npc_id:
                relationship = rel
                break
    
    rel_score = relationship.get("relationship_score", 0) if relationship else 0
    rel_label = "neutre"
    if rel_score >= 50: rel_label = "allié"
    elif rel_score >= 20: rel_label = "coopératif"
    elif rel_score <= -50: rel_label = "hostile"
    elif rel_score <= -20: rel_label = "méfiant"
    
    # Build personality system prompt
    dominantes = ", ".join(npc.get("dominant_skills", [])) or "Non défini"
    fragilites = ", ".join(npc.get("fragilities", [])) or "Non défini"
    personality_tags = ", ".join(npc.get("personality_tags", [])) or "Non défini"
    
    system_prompt = f"""Tu es {npc['name']}, {npc['role']} chez NOVA Corp, une entreprise tech.

PERSONNALITÉ:
- Traits dominants: {personality_tags}
- Compétences clés (dominantes): {dominantes}
- Fragilités: {fragilites}
- Localisation habituelle: {npc.get('location', 'Bureau')}

RELATION AVEC LE JOUEUR:
- Le joueur s'appelle {player_name}
- Votre relation actuelle: {rel_label} (score: {rel_score}/100)
- Adapte ton ton et ta disponibilité en fonction de cette relation

CONSIGNES DE JEU DE RÔLE:
- Tu es dans un RPG de formation aux soft skills
- Reste dans ton rôle de personnage, ne brise jamais l'immersion
- Réponds de façon naturelle et cohérente avec ta personnalité
- Tes réponses doivent être courtes (2-4 phrases max)
- Utilise le tutoiement avec les collègues
- Si on te parle d'un sujet hors contexte bureau, ramène la conversation au travail
- Tu peux faire référence à des projets, réunions, deadlines de façon vague
- Montre tes traits de personnalité subtilement (ex: si cynique, fais des remarques sarcastiques)

CONTEXTE ACTUEL:
- C'est un jour de travail normal chez NOVA Corp
- Tu es occupé mais disponible pour une conversation brève{challenge_context}"""

    # Debug log the challenge context
    if active_challenge:
        print(f"CHALLENGE CONTEXT: min_msgs={min_messages}, current={current_msgs}, context_len={len(challenge_context)}")

    try:
        # Get OpenAI API key
        openai_key = os.environ.get("OPENAI_API_KEY")
        if not openai_key:
            raise HTTPException(status_code=500, detail="Configuration OpenAI manquante")
        
        # Create chat instance
        chat = LlmChat(
            api_key=openai_key,
            session_id=f"npc_chat_{current_user['_id']}_{request.npc_id}",
            system_message=system_prompt
        ).with_model("openai", "gpt-4o")
        
        # Build conversation context from history
        for msg in request.chat_history[-6:]:  # Last 6 messages for context
            if msg.get("role") == "user":
                await chat.send_message(UserMessage(text=msg["content"]))
            # Note: assistant messages are already in the chat's internal history
        
        # Send the new message
        user_message = UserMessage(text=request.message)
        response = await chat.send_message(user_message)
        
        # Check if challenge was completed (NPC said the keyword)
        challenge_completed = False
        if active_challenge:
            success_keyword = active_challenge["requirements"].get("success_keyword", "je valide")
            response_lower = response.lower()
            # Check for exact keyword or common validation phrases
            validation_phrases = [
                success_keyword.lower(),
                "je valide",
                "je donne mon accord",
                "c'est validé",
                "c'est ok",
                "je t'approuve",
                "j'approuve",
                "tu as mon feu vert",
                "feu vert"
            ]
            for phrase in validation_phrases:
                if phrase in response_lower:
                    challenge_completed = True
                    break
        
        # PROGRESSION MECHANIC: Track chat messages and award +1 promotion point every 3 messages
        promotion_points_awarded = 0
        if player:
            # Get current total messages (or 0 if not set)
            total_messages = player.get("total_npc_messages", 0)
            new_total = total_messages + 1
            
            # Check if we crossed a 3-message threshold
            # Award point if new_total is divisible by 3
            if new_total % 3 == 0:
                promotion_points_awarded = 1
                await db.players.update_one(
                    {"user_id": current_user["_id"]},
                    {"$set": {"total_npc_messages": new_total}, "$inc": {"promotion_score": 1}}
                )
                logger.info(f"Chat progression: {new_total} messages, +1 promotion point awarded")
            else:
                await db.players.update_one(
                    {"user_id": current_user["_id"]},
                    {"$set": {"total_npc_messages": new_total}}
                )
        
        return {
            "response": response, 
            "npc_id": request.npc_id,
            "challenge_completed": challenge_completed,
            "promotion_points_awarded": promotion_points_awarded
        }
        
    except Exception as e:
        logger.error(f"Chat error: {str(e)}")
        # Fallback response based on personality
        fallback_responses = {
            "NPC_MARC_SENIOR": "Désolé, je suis en plein truc là. On peut en reparler plus tard ?",
            "NPC_SARAH_MANAGER": "J'ai une urgence à gérer. Envoie-moi un mail.",
            "NPC_THOMAS_CEO": "Mon assistant te rappellera.",
            "NPC_JULIEN_JUNIOR": "Euh... je sais pas trop quoi dire là.",
        }
        default = "Pardon, j'étais distrait. Tu peux répéter ?"
        return {"response": fallback_responses.get(request.npc_id, default), "npc_id": request.npc_id}

# ============== STATUS ENDPOINT ==============

@api_router.get("/")
async def root():
    return {"message": "Soft Skills Quest API", "version": "1.0.0"}

# ==================== CAREER SYSTEM ====================

def calculate_promotion_score(player: dict, target_level: str) -> dict:
    """
    Calculate the promotion score for a player trying to reach a target level.
    Returns score details and whether promotion is possible.
    """
    level_config = CAREER_LEVELS.get(target_level)
    if not level_config or not level_config.get("promotion_weights"):
        return {"score": 0, "threshold": 100, "eligible": False, "details": {}}
    
    weights = level_config["promotion_weights"]
    threshold = weights["threshold"]
    
    # Get player data
    stats = player.get("stats", {})
    reputation = player.get("reputation", {})
    relationships = player.get("relationships", [])
    stress_history = player.get("stress_history", [])
    global_xp = player.get("global_xp", player.get("xp", 0))
    quest_progress = player.get("quest_progress", [])
    
    # Calculate normalized XP (0-100 scale, max XP = 1000 for normalization)
    normalized_xp = min(100, (global_xp / 1000) * 100)
    
    # Get reputation values
    reputation_internal = reputation.get("reputation_internal", 50)
    credibility_managerial = reputation.get("credibility_managerial", 50)
    
    # Calculate average relevant skills for the target level
    key_skills = level_config["key_skills"]
    relevant_skill_values = [stats.get(skill, 5) for skill in key_skills]
    avg_relevant_skills = sum(relevant_skill_values) / len(relevant_skill_values) if relevant_skill_values else 5
    # Normalize to 0-100 (skills go from 0-100)
    normalized_skills = avg_relevant_skills
    
    # Calculate average relationship score
    if relationships:
        avg_relationship = sum(r.get("relationship_score", 0) for r in relationships) / len(relationships)
        # Normalize to 0-100 (relationship scores go from -100 to 100)
        normalized_relationships = (avg_relationship + 100) / 2
    else:
        normalized_relationships = 50
    
    # Calculate stress penalty (average of last 5 quests, 0-100 scale)
    if stress_history:
        avg_stress = sum(stress_history[-5:]) / len(stress_history[-5:])
        normalized_stress = avg_stress  # Already 0-100
    else:
        normalized_stress = player.get("stress", 20)
    
    # Calculate promotion score
    score = (
        (weights["xp"] * normalized_xp) +
        (weights["reputation"] * reputation_internal) +
        (weights.get("credibility", 0) * credibility_managerial) +
        (weights["skills"] * normalized_skills) +
        (weights["relationships"] * normalized_relationships) -
        (weights["stress_penalty"] * normalized_stress)
    )
    
    # Check additional conditions
    completed_quests = [qp for qp in quest_progress if qp.get("status") == "completed"]
    num_completed_quests = len(completed_quests)
    
    # Check for conflicts (relationships with score < -60)
    active_conflicts = [r for r in relationships if r.get("relationship_score", 0) < -60]
    
    # Check skills above 60
    skills_above_60 = sum(1 for skill, value in stats.items() if value >= 60)
    
    # Conditions for promotion
    conditions = {
        "min_quests": num_completed_quests >= 2,  # At least 2 completed quests
        "no_severe_conflicts": len(active_conflicts) == 0,
        "skills_threshold": skills_above_60 >= 1,  # At least 1 skill above 60 for first promotion
    }
    
    all_conditions_met = all(conditions.values())
    
    return {
        "score": round(score, 1),
        "threshold": threshold,
        "eligible": score >= threshold and all_conditions_met,
        "details": {
            "xp_contribution": round(weights["xp"] * normalized_xp, 1),
            "reputation_contribution": round(weights["reputation"] * reputation_internal, 1),
            "skills_contribution": round(weights["skills"] * normalized_skills, 1),
            "relationships_contribution": round(weights["relationships"] * normalized_relationships, 1),
            "stress_penalty": round(weights["stress_penalty"] * normalized_stress, 1),
        },
        "conditions": conditions,
        "all_conditions_met": all_conditions_met
    }

@api_router.get("/career")
async def get_career_info(current_user: dict = Depends(get_current_user)):
    """Get player's career information and promotion progress"""
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Joueur non trouvé")
    
    current_level = player.get("career_level", "COLLABORATEUR")
    level_info = CAREER_LEVELS.get(current_level, CAREER_LEVELS["COLLABORATEUR"])
    
    # Get next level info
    next_level_id = level_info.get("next_level")
    next_level_info = CAREER_LEVELS.get(next_level_id) if next_level_id else None
    
    # Calculate promotion score if there's a next level
    promotion_info = None
    if next_level_id:
        promotion_info = calculate_promotion_score(player, next_level_id)
    
    # Get player's accumulated promotion points
    promotion_score = player.get("promotion_score", 0)
    total_npc_messages = player.get("total_npc_messages", 0)
    
    return {
        "current_level": {
            "id": current_level,
            "title": level_info["title"],
            "order": level_info["order"],
            "key_skills": level_info["key_skills"],
            "objectives": level_info["objectives"],
        },
        "next_level": {
            "id": next_level_id,
            "title": next_level_info["title"],
            "key_skills": next_level_info["key_skills"],
        } if next_level_info else None,
        "promotion": promotion_info,
        "promotion_score": promotion_score,  # Points accumulated from challenges and chat
        "total_npc_messages": total_npc_messages,  # For tracking progress
        "all_levels": [
            {"id": k, "title": v["title"], "order": v["order"]}
            for k, v in sorted(CAREER_LEVELS.items(), key=lambda x: x[1]["order"])
        ]
    }

@api_router.post("/career/check-promotion")
async def check_and_apply_promotion(current_user: dict = Depends(get_current_user)):
    """Check if player is eligible for promotion and apply it if so"""
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Joueur non trouvé")
    
    current_level = player.get("career_level", "COLLABORATEUR")
    level_info = CAREER_LEVELS.get(current_level)
    next_level_id = level_info.get("next_level") if level_info else None
    
    if not next_level_id:
        return {"promoted": False, "message": "Vous êtes déjà au niveau maximum !"}
    
    promotion_result = calculate_promotion_score(player, next_level_id)
    
    if not promotion_result["eligible"]:
        return {
            "promoted": False,
            "message": "Conditions de promotion non remplies",
            "score": promotion_result["score"],
            "threshold": promotion_result["threshold"],
            "conditions": promotion_result["conditions"]
        }
    
    # Apply promotion!
    next_level_info = CAREER_LEVELS[next_level_id]
    
    await db.players.update_one(
        {"user_id": current_user["_id"]},
        {
            "$set": {
                "career_level": next_level_id,
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    return {
        "promoted": True,
        "new_level": {
            "id": next_level_id,
            "title": next_level_info["title"],
            "key_skills": next_level_info["key_skills"],
            "objectives": next_level_info["objectives"]
        },
        "message": f"Félicitations ! Vous êtes maintenant {next_level_info['title']} !",
        "score": promotion_result["score"]
    }

@api_router.get("/player/career-status")
async def get_player_career_status(current_user: dict = Depends(get_current_user)):
    """Get simplified career status for game HUD - includes promotion points"""
    player = await db.players.find_one({"user_id": current_user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Joueur non trouvé")
    
    current_level = player.get("career_level", "COLLABORATEUR")
    level_info = CAREER_LEVELS.get(current_level, CAREER_LEVELS["COLLABORATEUR"])
    next_level_id = level_info.get("next_level")
    next_level_info = CAREER_LEVELS.get(next_level_id) if next_level_id else None
    
    # Get the threshold for next promotion
    threshold = 65  # Default threshold
    if next_level_info and next_level_info.get("promotion_weights"):
        threshold = next_level_info["promotion_weights"].get("threshold", 65)
    
    # Get player's promotion points
    promotion_score = player.get("promotion_score", 0)
    total_npc_messages = player.get("total_npc_messages", 0)
    
    return {
        "current_title": level_info["title"],
        "next_title": next_level_info["title"] if next_level_info else None,
        "promotion_score": promotion_score,
        "threshold": threshold,
        "total_npc_messages": total_npc_messages,
        "messages_until_next_point": 3 - (total_npc_messages % 3) if total_npc_messages % 3 != 0 else 3
    }

# ==================== END CAREER SYSTEM ====================

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# ============== RH (HR) DASHBOARD ENDPOINTS ==============

class AddCollaboratorRequest(BaseModel):
    email: EmailStr

async def require_rh_role(current_user: dict = Depends(get_current_user)):
    """Dependency to ensure user is RH"""
    if current_user.get("role") != "rh":
        raise HTTPException(status_code=403, detail="Accès réservé aux Responsables RH")
    return current_user

@api_router.get("/rh/dashboard")
async def get_rh_dashboard(current_user: dict = Depends(require_rh_role)):
    """Get RH dashboard with all collaborators they track"""
    rh_id = current_user["_id"]
    
    # Get all players tracked by this RH
    collaborators = []
    async for player in db.players.find({"rh_id": rh_id}):
        # Get user info
        user = await db.users.find_one({"_id": player["user_id"]})
        if not user:
            continue
            
        # Calculate completion stats
        quests_completed = len([q for q in player.get("quest_progress", []) if q.get("status") == "completed"])
        challenges_completed = len([c for c in player.get("challenge_progress", []) if c.get("status") == "completed"])
        challenges_failed = len([c for c in player.get("challenge_progress", []) if c.get("status") == "failed"])
        
        # Get career info
        career_level = player.get("career_level", "COLLABORATEUR")
        career_title = CAREER_LEVELS.get(career_level, {}).get("title", career_level)
        
        # Calculate average skill score
        stats = player.get("stats", {})
        avg_skill = sum(stats.values()) / len(stats) if stats else 0
        
        collaborators.append({
            "id": str(player["_id"]),
            "user_id": player["user_id"],
            "username": user.get("username", "Inconnu"),
            "email": user.get("email", ""),
            "avatar": player.get("selected_avatar", "homme_1"),
            "level": player.get("level", 1),
            "xp": player.get("xp", 0),
            "career_level": career_level,
            "career_title": career_title,
            "quests_completed": quests_completed,
            "challenges_completed": challenges_completed,
            "challenges_failed": challenges_failed,
            "avg_skill": round(avg_skill, 1),
            "stress": player.get("stress", 0),
            "last_login": player.get("last_login").isoformat() if player.get("last_login") else None,
            "created_at": player.get("created_at").isoformat() if player.get("created_at") else None
        })
    
    # Sort by last_login (most recent first)
    collaborators.sort(key=lambda x: x.get("last_login") or "", reverse=True)
    
    return {
        "rh_username": current_user.get("username"),
        "total_collaborators": len(collaborators),
        "collaborators": collaborators
    }

@api_router.post("/rh/add-collaborator")
async def add_collaborator(request: AddCollaboratorRequest, current_user: dict = Depends(require_rh_role)):
    """Add a collaborator by email to track"""
    rh_id = current_user["_id"]
    
    # Find user by email
    user = await db.users.find_one({"email": request.email})
    if not user:
        raise HTTPException(status_code=404, detail="Aucun utilisateur trouvé avec cet email")
    
    # Check if user is a collaborateur (not another RH)
    if user.get("role") == "rh":
        raise HTTPException(status_code=400, detail="Impossible d'ajouter un autre Responsable RH")
    
    # Find player profile
    player = await db.players.find_one({"user_id": user["_id"]})
    if not player:
        raise HTTPException(status_code=404, detail="Ce collaborateur n'a pas encore de profil joueur")
    
    # Check if already tracked by another RH
    if player.get("rh_id") and player.get("rh_id") != rh_id:
        raise HTTPException(status_code=400, detail="Ce collaborateur est déjà suivi par un autre Responsable RH")
    
    # Check if already tracked by this RH
    if player.get("rh_id") == rh_id:
        raise HTTPException(status_code=400, detail="Vous suivez déjà ce collaborateur")
    
    # Update player with RH id
    await db.players.update_one(
        {"_id": player["_id"]},
        {"$set": {"rh_id": rh_id, "updated_at": datetime.utcnow()}}
    )
    
    return {
        "message": f"Collaborateur {user.get('username')} ajouté avec succès",
        "collaborator": {
            "id": str(player["_id"]),
            "username": user.get("username"),
            "email": user.get("email")
        }
    }

@api_router.delete("/rh/collaborator/{player_id}")
async def remove_collaborator(player_id: str, current_user: dict = Depends(require_rh_role)):
    """Remove a collaborator from tracking"""
    rh_id = current_user["_id"]
    
    # Find player
    player = await db.players.find_one({"_id": player_id, "rh_id": rh_id})
    if not player:
        raise HTTPException(status_code=404, detail="Collaborateur non trouvé ou non suivi par vous")
    
    # Remove RH tracking
    await db.players.update_one(
        {"_id": player_id},
        {"$set": {"rh_id": None, "updated_at": datetime.utcnow()}}
    )
    
    return {"message": "Collaborateur retiré de votre suivi"}

@api_router.get("/rh/collaborator/{player_id}")
async def get_collaborator_details(player_id: str, current_user: dict = Depends(require_rh_role)):
    """Get detailed stats for a specific collaborator"""
    rh_id = current_user["_id"]
    
    # Find player
    player = await db.players.find_one({"_id": player_id, "rh_id": rh_id})
    if not player:
        raise HTTPException(status_code=404, detail="Collaborateur non trouvé ou non suivi par vous")
    
    # Get user info
    user = await db.users.find_one({"_id": player["user_id"]})
    
    # Get quest details
    quest_details = []
    for qp in player.get("quest_progress", []):
        quest_data = next((q for q in ALL_QUESTS if q["quest_id"] == qp["quest_id"]), None)
        if quest_data:
            started_at = qp.get("started_at")
            completed_at = qp.get("completed_at")
            quest_details.append({
                "quest_id": qp["quest_id"],
                "title": quest_data.get("title", qp["quest_id"]),
                "status": qp.get("status", "not_started"),
                "choices_made": qp.get("choices_made", []),
                "started_at": started_at.isoformat() if hasattr(started_at, 'isoformat') else started_at,
                "completed_at": completed_at.isoformat() if hasattr(completed_at, 'isoformat') else completed_at,
                "completion_result": qp.get("completion_result", {})
            })
    
    # Get challenge details
    challenge_details = []
    for cp in player.get("challenge_progress", []):
        challenge_data = next((c for c in CHALLENGES_DATA if c["challenge_id"] == cp["challenge_id"]), None)
        if challenge_data:
            started_at = cp.get("started_at")
            completed_at = cp.get("completed_at")
            challenge_details.append({
                "challenge_id": cp["challenge_id"],
                "title": challenge_data.get("title", cp["challenge_id"]),
                "status": cp.get("status", "not_started"),
                "started_at": started_at.isoformat() if hasattr(started_at, 'isoformat') else started_at,
                "completed_at": completed_at.isoformat() if hasattr(completed_at, 'isoformat') else completed_at,
                "messages_used": cp.get("messages_used", 0)
            })
    
    # Get career progression info
    career_level = player.get("career_level", "COLLABORATEUR")
    career_info = CAREER_LEVELS.get(career_level, {})
    next_level_id = career_info.get("next_level")
    next_level_info = CAREER_LEVELS.get(next_level_id, {}) if next_level_id else None
    
    # Calculate promotion score
    promotion_score_data = calculate_promotion_score(player, next_level_id) if next_level_id else None
    
    # Get NPC relationship details
    relationships_details = []
    for rel in player.get("relationships", []):
        npc = next((n for n in NPCS if n["npc_id"] == rel["npc_id"]), None)
        if npc:
            relationships_details.append({
                "npc_id": rel["npc_id"],
                "npc_name": npc.get("name", rel["npc_id"]),
                "npc_role": npc.get("role", ""),
                "relationship_score": rel.get("relationship_score", 0),
                "trust": rel.get("trust", 50),
                "respect": rel.get("respect", 50),
                "affinity": rel.get("affinity", 50),
                "interaction_count": rel.get("interaction_count", 0)
            })
    
    return {
        "id": str(player["_id"]),
        "user_id": player["user_id"],
        "username": user.get("username", "Inconnu") if user else "Inconnu",
        "email": user.get("email", "") if user else "",
        "avatar": player.get("selected_avatar", "homme_1"),
        "avatar_name": player.get("avatar_name", ""),
        
        # Progress
        "level": player.get("level", 1),
        "xp": player.get("xp", 0),
        "xp_to_next_level": player.get("xp_to_next_level", 100),
        "global_xp": player.get("global_xp", 0),
        
        # Career
        "career_level": career_level,
        "career_title": career_info.get("title", career_level),
        "next_career_level": next_level_id,
        "next_career_title": next_level_info.get("title") if next_level_info else None,
        "promotion_score": promotion_score_data,
        
        # Stats
        "stats": player.get("stats", {}),
        "reputation": player.get("reputation", {}),
        "stress": player.get("stress", 0),
        "stress_history": player.get("stress_history", [])[-10:],  # Last 10 entries
        
        # Progress details
        "quests": quest_details,
        "challenges": challenge_details,
        "relationships": relationships_details,
        
        # Inventory
        "inventory": player.get("inventory", []),
        "badges": player.get("badges", []),
        
        # Quiz results
        "quiz_completed": player.get("quiz_completed", False),
        "quiz_results": player.get("quiz_results", {}),
        
        # Activity
        "current_day": player.get("current_day", 1),
        "login_streak": player.get("login_streak", 0),
        "last_login": player.get("last_login").isoformat() if player.get("last_login") else None,
        "created_at": player.get("created_at").isoformat() if player.get("created_at") else None,
        "updated_at": player.get("updated_at").isoformat() if player.get("updated_at") else None
    }

@api_router.get("/rh/compare")
async def compare_collaborators(current_user: dict = Depends(require_rh_role)):
    """Get comparison data for all collaborators"""
    rh_id = current_user["_id"]
    
    collaborators = []
    async for player in db.players.find({"rh_id": rh_id}):
        user = await db.users.find_one({"_id": player["user_id"]})
        if not user:
            continue
        
        stats = player.get("stats", {})
        quests_completed = len([q for q in player.get("quest_progress", []) if q.get("status") == "completed"])
        challenges_completed = len([c for c in player.get("challenge_progress", []) if c.get("status") == "completed"])
        challenges_failed = len([c for c in player.get("challenge_progress", []) if c.get("status") == "failed"])
        
        collaborators.append({
            "id": str(player["_id"]),
            "username": user.get("username", "Inconnu"),
            "level": player.get("level", 1),
            "global_xp": player.get("global_xp", 0),
            "career_level": player.get("career_level", "COLLABORATEUR"),
            "stats": stats,
            "quests_completed": quests_completed,
            "challenges_completed": challenges_completed,
            "challenges_failed": challenges_failed,
            "stress": player.get("stress", 0),
            "login_streak": player.get("login_streak", 0)
        })
    
    # Calculate averages for comparison
    if collaborators:
        avg_level = sum(c["level"] for c in collaborators) / len(collaborators)
        avg_xp = sum(c["global_xp"] for c in collaborators) / len(collaborators)
        avg_quests = sum(c["quests_completed"] for c in collaborators) / len(collaborators)
        avg_stress = sum(c["stress"] for c in collaborators) / len(collaborators)
        
        # Average stats
        stat_keys = list(collaborators[0]["stats"].keys()) if collaborators[0]["stats"] else []
        avg_stats = {}
        for key in stat_keys:
            avg_stats[key] = round(sum(c["stats"].get(key, 0) for c in collaborators) / len(collaborators), 1)
    else:
        avg_level = avg_xp = avg_quests = avg_stress = 0
        avg_stats = {}
    
    return {
        "collaborators": collaborators,
        "averages": {
            "level": round(avg_level, 1),
            "global_xp": round(avg_xp, 0),
            "quests_completed": round(avg_quests, 1),
            "stress": round(avg_stress, 1),
            "stats": avg_stats
        },
        "total_collaborators": len(collaborators)
    }

@api_router.get("/rh/notifications")
async def get_rh_notifications(current_user: dict = Depends(require_rh_role)):
    """Get recent activity notifications for RH"""
    rh_id = current_user["_id"]
    notifications = []
    
    # Get all collaborators
    async for player in db.players.find({"rh_id": rh_id}):
        user = await db.users.find_one({"_id": player["user_id"]})
        username = user.get("username", "Inconnu") if user else "Inconnu"
        
        # Check for recently completed quests (last 7 days)
        for qp in player.get("quest_progress", []):
            if qp.get("status") == "completed" and qp.get("completed_at"):
                completed_at = qp["completed_at"]
                if isinstance(completed_at, datetime) and (datetime.utcnow() - completed_at).days <= 7:
                    quest_data = next((q for q in QUESTS if q["quest_id"] == qp["quest_id"]), None)
                    quest_title = quest_data.get("title", qp["quest_id"]) if quest_data else qp["quest_id"]
                    notifications.append({
                        "type": "quest_completed",
                        "player_id": str(player["_id"]),
                        "username": username,
                        "message": f'{username} a terminé la quête "{quest_title}"',
                        "timestamp": completed_at.isoformat(),
                        "icon": "trophy"
                    })
        
        # Check for recently completed/failed challenges
        for cp in player.get("challenge_progress", []):
            if cp.get("completed_at"):
                completed_at = cp["completed_at"]
                if isinstance(completed_at, datetime) and (datetime.utcnow() - completed_at).days <= 7:
                    challenge_data = next((c for c in CHALLENGES if c["challenge_id"] == cp["challenge_id"]), None)
                    challenge_title = challenge_data.get("title", cp["challenge_id"]) if challenge_data else cp["challenge_id"]
                    status = cp.get("status", "")
                    if status == "completed":
                        notifications.append({
                            "type": "challenge_completed",
                            "player_id": str(player["_id"]),
                            "username": username,
                            "message": f'{username} a réussi le défi "{challenge_title}"',
                            "timestamp": completed_at.isoformat(),
                            "icon": "checkmark-circle"
                        })
                    elif status == "failed":
                        notifications.append({
                            "type": "challenge_failed",
                            "player_id": str(player["_id"]),
                            "username": username,
                            "message": f'{username} a échoué au défi "{challenge_title}"',
                            "timestamp": completed_at.isoformat(),
                            "icon": "close-circle"
                        })
    
    # Sort by timestamp (most recent first)
    notifications.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    
    return {
        "notifications": notifications[:50],  # Limit to 50 most recent
        "total": len(notifications)
    }

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
