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

## UI/UX
- White background theme with new logo
- Comic-book style speech bubbles
- Unified Quest/Challenge bubbles (dark style, yellow border)
- Separated icons: Quest (left), Challenge (right) with yellow background
- Contextual NPC buttons: "Quête" / "Défi" (yellow) vs "Discuter" (black)
- Auto-navigation when entering target rooms

## Architecture
```
/app
├── backend/
│   └── server.py       # FastAPI, JWT, OpenAI integration, Challenges
└── frontend/
    ├── app/
    │   ├── game.tsx        # Main game screen (NPC positions, room zones, challenge logic)
    │   ├── quest.tsx       # Quest dialogue screen
    │   ├── quests.tsx      # Quest list
    │   ├── challenges.tsx  # Challenge list
    │   ├── profile.tsx     # Player profile + PDF viewer
    │   └── settings.tsx    # Avatar selection
    └── components/
        └── DialogueBox.tsx # Comic-style dialogues
```

## Room Zones (for auto-navigation)
- salle_reunion: x: 0.60-0.95, y: 0.30-0.55
- salle_repos: x: 0.05-0.35, y: 0.50-0.80
- open_space: x: 0.05-0.45, y: 0.05-0.45
- bureau_rh: x: 0.55-0.85, y: 0.15-0.30
- bureau_direction: x: 0.60-0.95, y: 0.60-0.85

## NPC Position Layouts
- DEFAULT: No quests completed
- Q001_REUNION_TENDUE: After Quest 1
- Q002_DEADLINE_IMPOSSIBLE: After Quest 2
- Q003_CONFLIT_EQUIPE: After Quest 3

## Challenge System
| Challenge | Type | Trigger | Success | Failure |
|-----------|------|---------|---------|---------|
| CH001 | Timer | Quest 1 done | Talk to Thomas < 7s | Timeout |
| CH002 | Conversation | Quest 2 done | Antoine says "je valide" | 15 messages without validation |

## API Endpoints
- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/me`
- Player: `/api/player`, `/api/player/avatar-selection`
- NPCs: `/api/npcs`, `/api/npc/chat`
- Quests: `/api/quests`, `/api/quests/{id}/start`, `/api/quests/{id}/complete`
- Challenges: `/api/challenges`, `/api/challenges/{id}/start`, `/api/challenges/{id}/complete`, `/api/challenges/{id}/fail`

---

## Changelog

### February 26, 2025
- Fixed Quest hint bubble not appearing (CSS positioning conflict)
- Fixed NPC interaction bugs (improved nearest-NPC detection with ref-based approach)
- Redesigned Quest/Challenge bubbles UI:
  - Separated icons (Quest left, Challenge right)
  - Yellow background with black icons
  - Unified dark bubble style with labels "QUÊTE" / "DÉFI"
- Implemented contextual NPC buttons:
  - Yellow "Quête" button when NPC is quest-related
  - Yellow "Défi" button when NPC is challenge-related
  - Black "Discuter" button for other NPCs
- Implemented auto-navigation by room zones:
  - Player entering target room auto-opens quest page
- Enhanced conversation challenge system:
  - Antoine has free will (validates naturally when convinced)
  - Failure after 15 messages without validation
  - Expanded validation phrase detection

### Previous Session
- Implemented avatar selection in Settings page
- Added comic-book style dialogue boxes
- Created Challenge system (backend + frontend)
- Dynamic NPC positioning per quest
- PDF viewer with sharing capability

---

## Roadmap

### P0 (High Priority)
- [x] Fix Quest hint bubble
- [x] Fix NPC interaction bugs
- [x] Implement contextual NPC buttons
- [x] Auto-navigation by room zones
- [x] Challenge conversation validation

### P1 (Medium Priority)
- [ ] Implement Career progression system (based on 4 PDFs)
- [ ] Add in-game tutorial system
- [ ] Define more room zones for future quests

### P2 (Tech Debt)
- [ ] Migrate hardcoded data (NPCs, Quests, Challenges) to MongoDB
- [ ] Refactor game.tsx into smaller components/hooks
- [ ] Replace placeholder PDF files with final documents

### Backlog
- [ ] Relationship system enhancement
- [ ] Cloud synchronization for player progress
- [ ] Additional quests (Chapter 2+)
- [ ] Leaderboard / social features
