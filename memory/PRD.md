# Soft Skills Quest - Product Requirements Document

## Overview
**Soft Skills Quest** est un RPG corporatif web/mobile conçu pour enseigner les compétences relationnelles (soft skills) dans un environnement de bureau simulé.

## What's Been Implemented

### Backend (100% fonctionnel)
- [x] Authentication JWT (register, login) avec création automatique du profil joueur
- [x] 12 NPCs avec données complètes
- [x] 3 Quêtes complètes avec système de complétion enrichi
- [x] Chat NPC avec OpenAI GPT-4o - `/api/npc/chat`
- [x] Endpoint avatar - `/api/player/avatar`
- [x] Système de joueur complet avec relationships

### Frontend - Session actuelle

#### UI/UX Améliorations
- [x] **Fond blanc** sur toutes les pages (welcome, auth, profile, quests)
- [x] **Nouveau logo** intégré
- [x] **Blocs noirs (#202020)** pour les cartes dans profil et quêtes
- [x] **Contrastes améliorés** - texte blanc/gris sur fond noir, texte noir sur fond blanc
- [x] **Police Montserrat** sur tous les écrans

#### Page Mon Profil
- [x] **Bouton déconnexion** ajouté
- [x] **Avatars NPC réels** dans l'onglet Relations (remplace TopDownAvatar)
- [x] **Section Ressources** cliquable avec visionneuse PDF intégrée (WebView + Google Docs Viewer)
- [x] **Partage PDF** depuis la visionneuse (téléchargement + menu partage natif iOS)
- [x] **Section Badges** cliquable avec modal détails
- [x] **Modal détails badge** avec XP, quête, compétences

#### Page Quêtes
- [x] **Modal résultat quête terminée** - XP, level up, compétences, feedback, tips, items, badges
- [x] **Quêtes terminées cliquables** pour revoir le résultat

#### Page Quest (détails)
- [x] **Avatars NPC réels** pour quest giver et participants
- [x] **DialogueBox** avec avatars NPC réels
- [x] **DebriefModal refait** - fond blanc, couleurs lisibles (vert, violet, orange)

#### Page Bureaux (Game)
- [x] **Nouvelle carte** (947x1850px) intégrée
- [x] **Header blanc** avec icônes simples (liste, profil)
- [x] **Logo retiré** du header
- [x] **Panneau NPC** fond blanc avec bordure
- [x] **Fix interaction NPC** - utilise npcsRef pour PanResponder

## Tâches à venir (Priorité)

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
- [ ] **Remplacer les fichiers ressources PDF** par les bons documents
- [ ] Migrer données hardcodées (NPCs, Quêtes) vers MongoDB
- [ ] Système de relations joueur/NPC
- [ ] Synchronisation cloud du progrès
- [ ] Repositionner les NPCs sur la nouvelle carte des bureaux

## API Endpoints

### Authentication
- `POST /api/auth/register` - Inscription (crée automatiquement le profil joueur)
- `POST /api/auth/login` - Connexion

### Game
- `GET /api/quests` - Liste des quêtes
- `GET /api/npcs` - Liste des NPCs  
- `GET /api/player` - Données joueur
- `POST /api/npc/chat` - Chat avec NPC (LLM)
- `PUT /api/player/avatar` - Mise à jour avatar
- `POST /api/quests/{quest_id}/complete` - Compléter une quête

## 3rd Party Integrations
- **OpenAI GPT-4o** - Chat NPC intelligent
- **expo-image-picker** - Upload avatar
- **expo-sharing** - Partage de documents PDF
- **expo-file-system** - Téléchargement fichiers
- **@expo-google-fonts/montserrat** - Police personnalisée

## Architecture

```
/app
├── backend/
│   ├── .env              # MONGO_URL, DB_NAME, OPENAI_API_KEY, JWT_SECRET
│   └── server.py         # FastAPI app
└── frontend/
    ├── app/              # Screens (Expo Router)
    ├── src/
    │   ├── components/   # DialogueBox, DebriefModal, TopDownAvatar, etc.
    │   ├── theme/        # colors.ts avec COLORS, SPACING, FONTS
    │   └── store/        # Zustand store
    └── assets/
        ├── images/       # Logo, carte bureaux
        │   └── npcs/     # 12 sprites NPC
        └── resources/    # PDFs ressources
```

## Date de mise à jour
Décembre 2025
