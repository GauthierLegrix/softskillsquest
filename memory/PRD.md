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

### ✅ Frontend - UI complète
- [x] Écran de connexion/inscription avec thème jaune/noir
- [x] Logo intégré
- [x] Écran d'accueil avec stats joueur
- [x] Écran de création de personnage
- [x] Écran de liste des quêtes (`quests.tsx`) - affiche les 3 quêtes
- [x] Écran de détail/gameplay de quête avec gestion quêtes terminées
- [x] Écran de profil joueur
- [x] Écran de jeu (carte) avec joystick et NPCs - carte pleine largeur

### ✅ Corrections appliquées (25 fév 2026)
- [x] Encodage UTF-8 français corrigé dans `register.tsx`
- [x] Encodage UTF-8 corrigé dans `home.tsx`, `create-character.tsx`, etc.
- [x] 3 quêtes complètes ajoutées au backend
- [x] Carte du bureau élargie (pleine largeur écran)
- [x] Gestion des quêtes terminées (empêche de recommencer)
- [x] Affichage des erreurs lors du démarrage de quête

## Known Issues / In Progress

### 🔴 Haute priorité
1. **Mouvement joueur limité** - Le joystick fonctionne mais le personnage est contraint

### 🟡 Moyenne priorité
2. **Positionnement NPCs** - À affiner sur la carte

### 🔵 Backlog
- Migration des données hardcodées vers MongoDB
- Implémentation du système de relations (calcul de scores)
- Synchronisation cloud de la progression

## API Endpoints

### Auth
- `POST /api/auth/register` - Créer un compte
- `POST /api/auth/login` - Se connecter

### Player  
- `POST /api/player/create` - Créer personnage
- `GET /api/player` - Obtenir profil joueur

### NPCs
- `GET /api/npcs` - Liste des 12 NPCs

### Quests
- `GET /api/quests` - Liste des 3 quêtes
- `GET /api/quests/{id}` - Détail quête
- `POST /api/quests/{id}/start` - Démarrer quête
- `POST /api/quests/{id}/choice` - Appliquer un choix
- `POST /api/quests/{id}/complete` - Terminer quête

## Test Coverage
- 30 tests backend passés (pytest)

## Date de mise à jour
25 février 2026
