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

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    username: str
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

class PlayerCreate(BaseModel):
    avatar_name: str

class PlayerProfile(BaseModel):
    id: str
    user_id: str
    avatar_name: str
    level: int = 1
    xp: int = 0
    xp_to_next_level: int = 100
    stats: PlayerStats
    reputation: ReputationMetrics
    stress: int = 20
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
        {"id": "OBJ_1", "type": "GO_TO", "target": "ROOM_MEETING_SMALL", "text": "Rejoins la salle de réunion."},
        {"id": "OBJ_2", "type": "DIALOGUE", "target": "NPC_SARAH_MANAGER", "text": "Lance ta présentation."},
        {"id": "OBJ_3", "type": "CHOICE", "target": "NPC_MARC_SENIOR", "text": "Réponds à l'interruption de Marc."},
        {"id": "OBJ_4", "type": "RESOLVE", "target": "SCENE_END", "text": "Terminer la réunion."}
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
    user = {
        "_id": user_id,
        "email": user_data.email,
        "username": user_data.username,
        "password_hash": hash_password(user_data.password),
        "created_at": datetime.utcnow()
    }
    await db.users.insert_one(user)
    
    # Create token
    token = create_access_token({"sub": user_id})
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            username=user_data.username,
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
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["_id"],
        email=current_user["email"],
        username=current_user["username"],
        created_at=current_user["created_at"]
    )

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
        "talents": [],
        "inventory": [],
        "badges": [],
        "current_day": 1,
        "current_chapter": 1,
        "relationships": relationships,
        "quest_progress": [],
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
    player["id"] = player.pop("_id")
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
    
    # For MVP, return only the first quest
    return [FIRST_QUEST]

@api_router.get("/quests/{quest_id}")
async def get_quest(quest_id: str):
    if quest_id == FIRST_QUEST["quest_id"]:
        return FIRST_QUEST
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
    
    quest = FIRST_QUEST if quest_id == FIRST_QUEST["quest_id"] else None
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
    xp_to_next = player["xp_to_next_level"]
    
    # Level up check
    while new_xp >= xp_to_next:
        new_xp -= xp_to_next
        new_level += 1
        xp_to_next = get_xp_for_level(new_level)
    
    # Update inventory and badges
    inventory = player.get("inventory", [])
    player_badges = player.get("badges", [])
    
    for item in items:
        inventory.append(item)
    for badge in badges:
        player_badges.append(badge)
    
    # Update quest progress
    quest_progress = player.get("quest_progress", [])
    for qp in quest_progress:
        if qp["quest_id"] == quest_id:
            qp["status"] = "completed"
            qp["completed_at"] = datetime.utcnow()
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
    
    level_up = new_level > player["level"]
    
    return {
        "message": "Quête terminée !",
        "xp_gained": xp_gain,
        "new_xp": new_xp,
        "level": new_level,
        "level_up": level_up,
        "items_received": items,
        "badges_received": badges,
        "debrief": resolution_state.get("debrief", {})
    }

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

# ============== STATUS ENDPOINT ==============

@api_router.get("/")
async def root():
    return {"message": "Soft Skills Quest API", "version": "1.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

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
