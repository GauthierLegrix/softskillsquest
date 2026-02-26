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
- Dynamic NPC positioning per quest
- Challenge system (timer & conversation-based)
- PDF resources viewer with sharing
- Badge system

## UI/UX
- White background theme with new logo
- Comic-book style speech bubbles
- Unified Quest/Challenge bubbles (dark style, yellow border)
- Separated icons: Quest (left), Challenge (right)

## Architecture
```
/app
├── backend/
│   └── server.py       # FastAPI, JWT, OpenAI integration
└── frontend/
    ├── app/
    │   ├── game.tsx        # Main game screen
    │   ├── quest.tsx       # Quest dialogue screen
    │   ├── quests.tsx      # Quest list
    │   ├── challenges.tsx  # Challenge list
    │   ├── profile.tsx     # Player profile + PDF viewer
    │   └── settings.tsx    # Avatar selection
    └── components/
        └── DialogueBox.tsx # Comic-style dialogues
```

## Data Models
- **Player**: stats, reputation, relationships, quest_progress, challenge_progress, selected_avatar
- **NPC**: personality traits, skills, coefficients
- **Quest**: state machine with choices and effects
- **Challenge**: timer or conversation type, rewards/penalties

## API Endpoints
- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/me`
- Player: `/api/player`, `/api/player/avatar-selection`
- NPCs: `/api/npcs`, `/api/npc/chat`
- Quests: `/api/quests`, `/api/quests/{id}/start`, `/api/quests/{id}/complete`
- Challenges: `/api/challenges`, `/api/challenges/{id}/start`, `/api/challenges/{id}/complete`

---

## Changelog

### December 2024
- Fixed Quest hint bubble not appearing (CSS positioning conflict)
- Fixed NPC interaction bugs (improved nearest-NPC detection)
- Redesigned Quest/Challenge bubbles UI:
  - Separated icons (Quest left, Challenge right)
  - Yellow background with black icons
  - Unified dark bubble style with labels "QUÊTE" / "DÉFI"
  - Inline timer for timed challenges

### Previous Session
- Implemented avatar selection in Settings page
- Added comic-book style dialogue boxes
- Created Challenge system (backend + frontend)
- Dynamic NPC positioning per quest
- PDF viewer with sharing capability

---

## Roadmap

### P0 (High Priority)
- [ ] Test Challenge system thoroughly (timer + conversation validation)
- [ ] Use Editor Mode to finalize NPC positions

### P1 (Medium Priority)
- [ ] Implement Career progression system (based on 4 PDFs)
- [ ] Add in-game tutorial system

### P2 (Tech Debt)
- [ ] Migrate hardcoded data (NPCs, Quests, Challenges) to MongoDB
- [ ] Refactor game.tsx into smaller components/hooks
- [ ] Replace placeholder PDF files with final documents

### Backlog
- [ ] Relationship system enhancement
- [ ] Cloud synchronization for player progress
- [ ] Additional quests (Chapter 2+)
