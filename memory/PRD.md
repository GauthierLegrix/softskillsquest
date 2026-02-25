# Soft Skills Quest - Product Requirements Document

## Overview
**Soft Skills Quest** est un RPG corporatif web/mobile conçu pour enseigner les compétences relationnelles (soft skills) dans un environnement de bureau simulé.

## User Persona
- Employés en entreprise souhaitant développer leurs soft skills
- Formateurs RH utilisant un outil ludique
- Utilisateurs francophones principalement

## Core Requirements

### Gameplay
- Navigation libre dans une carte de bureau
- Interaction avec 12 PNJs (Non-Player Characters)
- Système de quêtes avec choix multiples et conséquences
- Statistiques de joueur (communication, leadership, résilience, etc.)
- Système de relations avec les PNJs
- Progression par XP et niveaux

### Technical Stack
- **Frontend**: React Native / Expo (web compatible)
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Authentication**: JWT (email/password)

## What's Been Implemented

### ✅ Backend (100% fonctionnel)
- [x] Authentication JWT (register, login, token validation)
- [x] 12 NPCs avec données complètes (personnalité, compétences, couleurs)
- [x] 3 Quêtes complètes avec dialogues et choix multiples
  - Q001: La réunion tendue
  - Q002: Le deadline impossible  
  - Q003: Le conflit d'équipe
- [x] Système de joueur (création, stats, progression)
- [x] Système de relations NPC
- [x] Endpoints de progression de quête (start, choice, complete)
- [x] Sauvegarde/chargement de partie

### ✅ Frontend - UI de base
- [x] Écran de connexion/inscription avec thème jaune/noir
- [x] Logo intégré
- [x] Écran d'accueil avec stats joueur
- [x] Écran de création de personnage
- [x] Écran de liste des quêtes (nouveau)
- [x] Écran de détail/gameplay de quête
- [x] Écran de profil joueur
- [x] Écran de jeu (carte) avec joystick et NPCs

### ✅ Corrections appliquées
- [x] Encodage UTF-8 français corrigé dans tous les fichiers frontend
- [x] 3 quêtes ajoutées au backend
- [x] Navigation vers liste des quêtes depuis l'accueil

## Known Issues / In Progress

### 🔴 Haute priorité
1. **Mouvement joueur limité** - Le joystick fonctionne mais le personnage est contraint dans une zone restreinte

### 🟡 Moyenne priorité
2. **Carte de bureau** - Utilise `office_map.png` générique (utilisateur a fourni `plan-bureaux.jpg` mais non intégré)
3. **Sprites NPC** - Les 12 sprites sont présents mais positionnement à affiner

### 🔵 Backlog
- Migration des données hardcodées vers MongoDB
- Implémentation du système de relations (calcul de scores)
- Synchronisation cloud de la progression
- Amélioration de la détection de collision sur la carte

## Assets disponibles
- `/app/frontend/assets/images/logo.png` - Logo du jeu
- `/app/frontend/assets/images/office_map.png` - Carte actuelle
- `/app/frontend/assets/images/npcs/` - 12 sprites NPC top-down

## API Endpoints

### Auth
- `POST /api/auth/register` - Créer un compte
- `POST /api/auth/login` - Se connecter
- `GET /api/auth/me` - Obtenir infos utilisateur

### Player
- `POST /api/player/create` - Créer personnage
- `GET /api/player` - Obtenir profil joueur
- `PUT /api/player/stats` - Mettre à jour stats

### NPCs
- `GET /api/npcs` - Liste des 12 NPCs
- `GET /api/npcs/{id}` - Détail NPC

### Quests
- `GET /api/quests` - Liste des 3 quêtes
- `GET /api/quests/{id}` - Détail quête
- `POST /api/quests/{id}/start` - Démarrer quête
- `POST /api/quests/{id}/choice` - Appliquer un choix
- `POST /api/quests/{id}/complete` - Terminer quête

### Save
- `POST /api/save` - Sauvegarder
- `GET /api/save` - Charger

## Test Coverage
- 30 tests backend passés (pytest)
- Couverture: auth, NPCs, quests, player

## Date de mise à jour
25 février 2026
