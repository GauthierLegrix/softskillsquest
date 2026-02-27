# Soft Skills Quest - PRD

## Original Problem Statement
Web-compatible mobile RPG game to teach soft skills in a corporate environment. Players navigate an office, interact with NPCs, and complete quests.

## Core Features (Implemented)
- JWT Authentication (login/register)
- **User Roles**: Collaborateur (player) / Responsable RH (manager) - NEW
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
- **Interactive Quest System** (map-based objectives)
- **HR Dashboard** (for RH role) - NEW

## HR Manager (Responsable RH) System - NEW
### Features
- **Dashboard**: Overview of all tracked collaborators
- **Add Collaborators**: By email (must exist in database)
- **Detailed Stats View**: Full profile, skills, quests, challenges, badges
- **Notifications**: Real-time alerts when collaborators complete quests/challenges
- **Comparison**: Compare collaborators' performance
- **Export**: PDF/Excel reports (TODO)

### Relationship
- One RH can track multiple collaborators
- One collaborator has only one RH
- Automatic assignment (no approval needed)

### API Endpoints
- `GET /api/rh/dashboard` - List all tracked collaborators
- `POST /api/rh/add-collaborator` - Add collaborator by email
- `DELETE /api/rh/collaborator/{id}` - Remove collaborator
- `GET /api/rh/collaborator/{id}` - Detailed stats
- `GET /api/rh/compare` - Comparison data
- `GET /api/rh/notifications` - Recent activity alerts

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

### Progression Points System
Points de progression accumulés via les actions du joueur:
- **Défi réussi** : +5 points de promotion
- **Défi échoué** : -2 points de promotion  
- **Chat avec PNJ** : +1 point tous les 3 messages échangés

## Interactive Quest System (NEW)
### Quest #1 - La réunion tendue (4 Objectives)
1. **GO_TO_ZONE** - Aller dans la salle de réunion
2. **INTERACT_MARKER** - Lancer la présentation (marqueur sur la carte)
3. **DIALOGUE_CHOICE** - Répondre à l'interruption de Marc (timer 5s avant dialogue)
4. **LEAVE_ZONE** - Terminer la réunion (quitter la zone)

### Quest #2 - Le deadline impossible (4 Objectives)
1. **GO_TO_ZONE** - Aller dans le bureau manager
2. **GO_TO_MARKER** - Se positionner devant Sarah
3. **DIALOGUE_CHOICE** - Écouter l'annonce du deadline
4. **LEAVE_ZONE** - Quitter le bureau manager

### Quest #3 - Le conflit d'équipe (4 Objectives)
1. **CHAT_WITH_NPC** - Discuter avec Emma (minimum 3 messages)
2. **GO_TO_MARKER** - Aller à la machine à café (icône ☕, trigger_countdown: 5s)
3. **DIALOGUE_CHOICE** - Lucas t'interpelle (auto_trigger: true)
4. **LEAVE_ZONE** - Sortir de la salle de repos

### Flow Technique
```
quests.tsx → /game (startInteractiveQuest) → game.tsx gère objectifs 1-2 
→ /quest (fromInteractive=true) → quest.tsx dialogue objectif 3 
→ /game (continueInteractiveQuest) → game.tsx objectif 4 → completeInteractiveQuest()
```

## UI/UX
- White background theme with new logo
- Comic-book style speech bubbles
- Unified Quest/Challenge bubbles (dark style, yellow border)
- Contextual NPC buttons: "Quête" / "Défi" (yellow) vs "Discuter" (black)
- Auto-navigation when entering target rooms
- Career section in profile with progression bar
- **Key skills display with icons and progress bars in HUD**
- **Objective tracker for interactive quests**

## Room Zones (for auto-navigation)
- salle_reunion: x: 0.60-0.95, y: 0.30-0.55
- salle_repos: x: 0.05-0.35, y: 0.50-0.80
- open_space: x: 0.05-0.45, y: 0.05-0.45
- bureau_rh: x: 0.55-0.85, y: 0.15-0.30
- bureau_direction: x: 0.60-0.95, y: 0.60-0.85

## API Endpoints
- Auth: `/api/auth/register`, `/api/auth/login`, `/api/auth/me`
- Player: `/api/player`, `/api/player/avatar-selection`, `/api/player/career-status`
- NPCs: `/api/npcs`, `/api/npc/chat`
- Quests: `/api/quests`, `/api/quests/{id}/start`, `/api/quests/{id}/complete`
- Challenges: `/api/challenges`, `/api/challenges/{id}/start`, `/api/challenges/{id}/complete`, `/api/challenges/{id}/fail`
- Career: `/api/career`, `/api/career/check-promotion`
- Welcome Back: `/api/player/welcome-back`

---

## Changelog

### December 2025 (Current Session)
- **Fixed Interactive Quest Completion Bug (P0)**:
  - Added `isInteractiveMode` local state in quest.tsx for reliable tracking
  - Modified handleCompleteQuest/handleCloseDebrief to check both state and URL params
  - Changed button text to "Retourner dans la salle" in interactive mode
  - Added setShowObjectiveTracker(true) on return from dialogue in game.tsx
  - Added debug logging throughout the interactive quest flow

### February 26, 2025 (Session 4)
- **Implemented Progression Mechanics** (Backend):
  - +5 promotion points for successful challenge completion
  - -2 promotion points for failed challenges  
  - +1 promotion point every 3 messages exchanged with NPCs
- **Added Visual Feedback** (Frontend):
  - New `PointsToast` component with smooth animations
  - Toast notifications for all point gains/losses

### February 26, 2025 (Session 3)
- **Redesigned "Mon profil" page** with modern UI
- **Added Interactive Quest System** for Quest #1
- **Added Quest #4 and #5** (Client furieux, Priorités conflictuelles)

---

## Roadmap

### P0 (Completed)
- [x] Career system Phase 1 (UI + basic promotion logic)
- [x] Contextual NPC buttons
- [x] Auto-navigation by zones
- [x] Redesign profile page with key skills focus
- [x] Progression mechanics (+5/-2 for challenges, +1/3 messages for chat)
- [x] Interactive quest system for Quest #1
- [x] **Fix interactive quest completion bug**
- [x] **Interactive Quest #2** (Le deadline impossible)
- [x] **Interactive Quest #3** (Le conflit d'équipe) - NEW objectives: CHAT_WITH_NPC, GO_TO_MARKER with trigger_countdown
- [x] **Bug Fix: Quiz skills added to player stats** - loadPlayer() called after quiz completion
- [x] **Bug Fix: HUD career progress bar** - now uses promotion.score to match profile page

### P1 (Next)
- [ ] Fix Editor Mode (`SyntaxError` in game.tsx) - RECURRING ISSUE
- [ ] Clarify initial player stats logic (user decision pending)
- [ ] Integrate full NPC data (backstories, fragilités from PDF)
- [ ] Define weights for all promotion levels

### P2 (Tech Debt)
- [ ] Migrate hardcoded data to MongoDB
- [ ] Refactor game.tsx into smaller components (>3000 lines)
- [ ] Fix TypeScript type errors across the codebase

### Backlog
- [ ] Convert more quests to interactive mode
- [ ] New rooms/NPCs unlocked by promotion
- [ ] Level-specific quests
- [ ] Tutorial system
- [ ] Relationship system implementation
- [ ] Cloud synchronization

---

## Known Issues
1. **Editor Mode SyntaxError** - Blocks content creation, needs fix
2. **Initial Player Stats Confusion** - User decision pending on starting values
3. **TypeScript Errors** - Non-blocking but should be addressed

## Testing Notes
- **CRITICAL**: Create NEW user accounts for testing quest changes
- Old accounts may have corrupted/stale quest data
- Expo cache may be stale after frontend changes (restart expo if needed)
