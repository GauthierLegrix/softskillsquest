# Soft Skills Quest - PRD

## Original Problem Statement
Web-compatible mobile RPG game to teach soft skills in a corporate environment. Players navigate an office, interact with NPCs, and complete quests.

## Core Features (Implemented)
- JWT Authentication (login/register)
- Free-roam movement on office map
- Quest system with branching dialogues
- NPC chat powered by OpenAI GPT-4
- Avatar selection system (8 avatars)
- Comic-style dialogue boxes
- Dynamic NPC positioning per quest (4 layouts)
- Challenge system (timer & conversation-based)
- PDF resources viewer with sharing
- Badge system
- **Career progression system** (7 levels)

## Career System
### Levels
1. **Collaborateur** - Communication, Résilience, Organisation
2. **Chef de projet** - Organisation, Influence, Communication
3. **Référent** - Influence, Analyse, Leadership
4. **Manager** - Leadership, Relationnel, Communication
5. **Responsable de département** - Organisation, Leadership, Influence
6. **Director** - Analyse, Leadership, Résilience
7. **CEO** - Leadership, Influence, Communication

### Promotion Score Formula
```
promotion_score = 
  (XP_weight × normalized_xp) +
  (Reputation_weight × reputation_internal) +
  (Credibility_weight × credibility_managerial) +
  (Skill_weight × avg_relevant_skills) +
  (Relationship_weight × average_relationship_score) -
  (Stress_penalty × stress_average_last_5_quests)
```

### Collaborateur → Chef de projet weights
- XP: 0.20, Reputation: 0.25, Skills: 0.25, Relationships: 0.20, Stress penalty: 0.10
- Threshold: 65

### Progression Points System (NEW - Feb 26, 2025)
Points de progression accumulés via les actions du joueur:
- **Défi réussi** : +5 points de promotion
- **Défi échoué** : -2 points de promotion  
- **Chat avec PNJ** : +1 point tous les 3 messages échangés

Ces points sont stockés dans `promotion_score` et consultables via `/api/player/career-status`

## UI/UX
- White background theme with new logo
- Comic-book style speech bubbles
- Unified Quest/Challenge bubbles (dark style, yellow border)
- Contextual NPC buttons: "Quête" / "Défi" (yellow) vs "Discuter" (black)
- Auto-navigation when entering target rooms
- Career section in profile with progression bar
- **NEW: Redesigned profile page with prominent key skills display**

## Quest Screen (Redesigned - Feb 26, 2025)
### Visual Novel Style Interface
- **Dark theme** background (#1a1a2e)
- **Header HUD:**
  - Back button, quest title centered
  - Stress indicator (pulse icon + value)
- **Chat History** (top, scrollable):
  - Player messages: yellow bubble, right-aligned
  - NPC messages: dark bubble with small avatar, left-aligned
  - Shows speaker name for NPCs
- **NPC Face Avatar** (center, large):
  - Full-size character portrait during dialogue
  - Uses new compressed face images (600x800, ~400KB each)
- **Dialogue Box** (bottom):
  - Speaker name in yellow
  - Dialogue text in white
  - "Toucher pour continuer" prompt
- **NPC Face Assets:**
  - Located: `/app/frontend/assets/images/npc_faces/`
  - Characters: Marc, Sarah, Julien, Amina, Thomas, Clara, Hugo, Lea, Antoine, Sofia, Lucas, Emma

## Game HUD (Redesigned - Feb 26, 2025)
### Simplified Header with Career Progress
- **Dark theme** (#1a1a1a background) with yellow border accent
- **Single row layout:**
  - Player avatar with level badge (clickable → profile)
  - Current career title (e.g., "Collaborateur")
  - Next promotion target (e.g., "→ Chef de projet") in yellow
  - Career progression bar
  - Points progress (e.g., "22 / 65 pts")
- **Removed:** Action buttons (quests, challenges, settings icons) - already accessible from home
- **Removed:** Stats row (stress, communication, organisation, résilience) - too small/cluttered
- **Result:** Cleaner header, map moved up automatically

## Profile Page (Redesigned - Feb 26, 2025)
### Layout Structure
1. **Hero Section** (dark card, compact)
   - Avatar with edit badge
   - Player name, career title badge
   - Level & XP display
   
2. **Key Skills Card** (prominent, yellow border) **WITH ANIMATIONS**
   - Displays 3 key skills for current career role
   - Each skill shows: icon, name, value, progress bar
   - Visual emphasis with star icon in header
   - **Animations:**
     - Staggered entrance (slide-in from right)
     - Progress bar fill animation
     - Subtle pulse on skill icons
   
3. **Quick Stats Row** (2 columns)
   - Stress meter with colored indicator
   - Reputation score
   
4. **Career Progression Card** (dark)
   - Progress bar to next promotion
   - Points display
   - "Postuler" button when eligible
   
5. **Collapsible Other Stats** (toggle)
   - Shows non-key skills in compact format
   
6. **Tabs** (Relations / Inventaire)
   - Light background pills style
   - Relations with NPC avatars
   - Inventory with resources & badges

## Room Zones (for auto-navigation)
- salle_reunion: x: 0.60-0.95, y: 0.30-0.55
- salle_repos: x: 0.05-0.35, y: 0.50-0.80
- open_space: x: 0.05-0.45, y: 0.05-0.45
- bureau_rh: x: 0.55-0.85, y: 0.15-0.30
- bureau_direction: x: 0.60-0.95, y: 0.60-0.85

## API Endpoints
- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/me`
- Player: `/api/player`, `/api/player/avatar-selection`, `/api/player/career-status` (NEW)
- NPCs: `/api/npcs`, `/api/npc/chat`
- Quests: `/api/quests`, `/api/quests/{id}/start`, `/api/quests/{id}/complete`
- Challenges: `/api/challenges`, `/api/challenges/{id}/start`, `/api/challenges/{id}/complete`, `/api/challenges/{id}/fail`
- **Career**: `/api/career`, `/api/career/check-promotion`

---

## Changelog

### February 26, 2025 (Session 4)
- **Implemented Progression Mechanics** (Backend):
  - +5 promotion points for successful challenge completion
  - -2 promotion points for failed challenges  
  - +1 promotion point every 3 messages exchanged with NPCs
  - New fields: `promotion_score`, `total_npc_messages` in player profile
  - New endpoint: `/api/player/career-status` for HUD display
- **Tests**: 49 backend tests passing (new test file: `test_progression_api.py`)
- **Added Visual Feedback** (Frontend):
  - New `PointsToast` component with smooth animations
  - Toast notifications for all point gains/losses (challenges & chat)
  - HUD now displays accumulated `promotion_score`
  - Career info reloads automatically after point changes

### February 26, 2025 (Session 3)
- **Redesigned "Mon profil" page** with modern UI:
  - New compact hero section with horizontal layout
  - **Prominent key skills card** (yellow border) showing 3 role-specific skills
  - Quick stats row (Stress + Reputation) in compact format
  - Career progression card with progress bar
  - Collapsible toggle for non-key skills
  - Simplified tabs (Relations/Inventaire only)
  - Cleaned up code: removed duplicate styles, unused career styles

### February 26, 2025 (Session 2)
- Added career progression system (7 levels)
- Implemented promotion score calculation with multi-criteria
- Added career section to profile page with:
  - Current role title and key skills
  - Objectives per role
  - Progression bar toward next level
  - Conditions status (quests, conflicts, skills)
- Made Quest/Challenge bubbles clickable to details page
- Added first objective text in quest bubble
- Moved editor button to map (top left)

### February 26, 2025 (Session 1)
- Fixed Quest hint bubble not appearing
- Fixed NPC interaction bugs
- Redesigned Quest/Challenge bubbles UI
- Implemented contextual NPC buttons
- Implemented auto-navigation by room zones
- Enhanced conversation challenge system

---

## Roadmap

### P0 (Completed)
- [x] Career system Phase 1 (UI + basic promotion logic)
- [x] Contextual NPC buttons
- [x] Auto-navigation by zones
- [x] Redesign profile page with key skills focus
- [x] **Progression mechanics** (+5/-2 for challenges, +1/3 messages for chat)

### P1 (Next)
- [ ] Fix Editor Mode (`SyntaxError` in game.tsx)
- [ ] Define weights for all promotion levels (currently only Collaborateur → Chef de projet)
- [ ] Add promotion celebration modal
- [ ] Track global_xp in quests/challenges
- [ ] Boss Quest system (promotion requirement)

### P2 (Tech Debt)
- [ ] Migrate hardcoded data to MongoDB
- [ ] Refactor game.tsx into smaller components
- [ ] Fix TypeScript type errors across the codebase

### Backlog
- [ ] New rooms/NPCs unlocked by promotion
- [ ] Level-specific quests
- [ ] Tutorial system
- [ ] Relationship system implementation
- [ ] Cloud synchronization
