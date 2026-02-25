# Soft Skills Quest - Product Requirements Document

## Overview
**Soft Skills Quest** est un RPG corporatif web/mobile conçu pour enseigner les compétences relationnelles (soft skills) dans un environnement de bureau simulé.

## User Persona
- Employés en entreprise souhaitant développer leurs soft skills
- Formateurs RH utilisant un outil ludique
- Utilisateurs francophones principalement

## Core Requirements

### Gameplay
- Navigation libre dans une carte de bureau (drag du marker)
- Interaction avec 12 PNJs (Non-Player Characters)
- **Chat IA avec les NPCs** via OpenAI GPT-4o
- Système de quêtes avec choix multiples et conséquences
- Statistiques de joueur (communication, leadership, résilience, etc.)
- Système de relations avec les PNJs
- Progression par XP et niveaux

### Technical Stack
- **Frontend**: React Native / Expo (web compatible)
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Authentication**: JWT (email/password)
- **LLM**: OpenAI GPT-4o via emergentintegrations

## What's Been Implemented

### ✅ Backend (100% fonctionnel)
- [x] Authentication JWT (register, login, token validation)
- [x] 12 NPCs avec données complètes (personnalité, compétences, couleurs)
- [x] 3 Quêtes complètes avec dialogues et choix multiples
- [x] **Chat NPC avec OpenAI GPT-4o** - `/api/npc/chat`
- [x] **Endpoint avatar** - `/api/player/avatar`
- [x] Système de joueur (création, stats, progression)
- [x] Système de relations NPC
- [x] Endpoints de progression de quête

### ✅ Frontend - UI complète
- [x] Écran de connexion/inscription avec thème jaune/noir
- [x] Écran d'accueil avec stats joueur
- [x] Écran de liste des quêtes
- [x] **Carte de bureau FULLSCREEN** (joystick supprimé)
- [x] **Drag du marker joueur** pour déplacement
- [x] **Chat modal avec NPCs** alimenté par LLM
- [x] **Changement d'avatar** (caméra + galerie)
- [x] Écran de profil avec gestion avatar
- [x] Boutons Quêtes/Stats dans header du jeu

### ✅ Corrections appliquées (25 fév 2026)
- [x] Carte du bureau en plein écran
- [x] Suppression du joystick - déplacement par drag
- [x] Boutons déplacés en haut de l'écran
- [x] Chat LLM avec personnalité NPC
- [x] Upload avatar (caméra + galerie)
- [x] Encodage UTF-8 français corrigé

## API Endpoints

### Auth
- `POST /api/auth/register` - Créer un compte
- `POST /api/auth/login` - Se connecter

### Player
- `POST /api/player/create` - Créer personnage
- `GET /api/player` - Obtenir profil joueur
- `PUT /api/player/avatar` - Mettre à jour avatar

### NPCs
- `GET /api/npcs` - Liste des 12 NPCs
- `POST /api/npc/chat` - **Chat LLM avec un NPC**

### Quests
- `GET /api/quests` - Liste des 3 quêtes
- `POST /api/quests/{id}/start` - Démarrer quête
- `POST /api/quests/{id}/choice` - Appliquer un choix
- `POST /api/quests/{id}/complete` - Terminer quête

## Test Coverage
- 30 tests backend passés (pytest)
- Chat LLM testé avec succès

## 3rd Party Integrations
- **OpenAI GPT-4o** - Chat NPC intelligent
- **expo-image-picker** - Upload avatar

## Date de mise à jour
25 février 2026
