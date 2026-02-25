# Soft Skills Quest - Product Requirements Document

## Overview
**Soft Skills Quest** est un RPG corporatif web/mobile conçu pour enseigner les compétences relationnelles (soft skills) dans un environnement de bureau simulé.

## What's Been Implemented

### Backend (100% fonctionnel)
- [x] Authentication JWT (register, login) - Routes: `/api/auth/register`, `/api/auth/login`
- [x] 12 NPCs avec données complètes
- [x] 3 Quêtes complètes
- [x] Chat NPC avec OpenAI GPT-4o - `/api/npc/chat`
- [x] Endpoint avatar - `/api/player/avatar`
- [x] Système de joueur complet

### Frontend - Dernières modifications (Session actuelle)

#### Phase 1 : Nouvelle identité visuelle (COMPLÉTÉE)
- [x] **Palette de couleurs** appliquée sur toutes les pages
  - Primary: #feeb17 (Jaune)
  - Background: #202020 (Noir/Gris foncé)
  - Accents: pink (#d82887), green (#26a94f), orange (#ef7c19), blue (#108bcc)
- [x] **Police Montserrat** intégrée via @expo-google-fonts/montserrat
  - Appliquée sur tous les écrans: welcome, auth, home, game, profile, quests, quest
  - Variantes utilisées: Light, Regular, Medium, SemiBold, Bold
- [x] **Écran d'accueil** (welcome.tsx) - Design moderne avec gradient et features
- [x] **Écrans d'authentification** refactorisés avec nouveau design
  - login.tsx: Gradient background, boutons arrondis (pill-style), police Montserrat
  - register.tsx: Même style cohérent, corrigé l'erreur COLORS.textGold
- [x] **Redirection après login** → Vers `/game` (au lieu de `/home`)

#### Fonctionnalités existantes
- [x] Carte de bureau avec plan uploadé
- [x] Déplacement par drag du marker joueur (joystick supprimé)
- [x] Chat modal avec NPCs alimenté par LLM OpenAI
- [x] Changement d'avatar (caméra + galerie via expo-image-picker)
- [x] NPCs positionnés sur la carte
- [x] Système de quêtes fonctionnel

## Tâches à venir (Priorité)

### P1 - Navigation directe (FAIT)
- [x] Après login → écran game directement

### P2 - Système de carrière Backend
- [ ] Créer collections MongoDB pour Rôles et Parcours
- [ ] Modèle de données basé sur les 4 PDFs utilisateur
- [ ] Endpoint pour récupérer le rôle du joueur
- [ ] Endpoint pour progression de carrière

### P3 - Système de carrière Frontend
- [ ] Afficher le rôle actuel sur l'écran profil
- [ ] Afficher 3 soft skills dominantes du rôle
- [ ] UI de progression de carrière

### P4 - Tutoriels in-game
- [ ] Overlay explicatif pour le déplacement (premier lancement)
- [ ] Indices contextuels pendant les quêtes

## Backlog / Futur
- [ ] Migrer données hardcodées (NPCs, Quêtes) vers MongoDB
- [ ] Système de relations joueur/NPC
- [ ] Synchronisation cloud du progrès

## API Endpoints clés

### Authentication
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion

### Game
- `GET /api/quests` - Liste des quêtes
- `GET /api/npcs` - Liste des NPCs
- `GET /api/player` - Données joueur
- `POST /api/npc/chat` - Chat avec NPC (LLM)
- `PUT /api/player/avatar` - Mise à jour avatar

## 3rd Party Integrations
- **OpenAI GPT-4o** - Chat NPC intelligent (clé API dans backend/.env)
- **expo-image-picker** - Upload avatar
- **expo-linear-gradient** - Effets visuels
- **@expo-google-fonts/montserrat** - Police personnalisée

## Architecture

```
/app
├── backend/
│   ├── .env              # MONGO_URL, DB_NAME, OPENAI_API_KEY, JWT_SECRET
│   └── server.py         # FastAPI app avec auth, game logic, LLM chat
└── frontend/
    ├── app/
    │   ├── (auth)/       # login.tsx, register.tsx
    │   ├── _layout.tsx   # Layout principal, charge les fonts
    │   ├── welcome.tsx   # Écran d'accueil
    │   ├── home.tsx      # Menu principal
    │   ├── game.tsx      # Écran de jeu (carte + NPCs)
    │   ├── profile.tsx   # Profil joueur
    │   ├── quest.tsx     # Détails quête
    │   └── quests.tsx    # Liste des quêtes
    ├── src/
    │   ├── theme/colors.ts  # Palette et constantes design
    │   ├── store/        # Zustand store
    │   └── components/   # Composants réutilisables
    └── assets/
        └── images/       # Logo, carte, sprites NPCs
```

## Date de mise à jour
Décembre 2025
