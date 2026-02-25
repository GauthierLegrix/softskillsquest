# Soft Skills Quest - Product Requirements Document

## Overview
**Soft Skills Quest** est un RPG corporatif web/mobile conçu pour enseigner les compétences relationnelles (soft skills) dans un environnement de bureau simulé.

## What's Been Implemented

### ✅ Backend (100% fonctionnel)
- [x] Authentication JWT (register, login)
- [x] 12 NPCs avec données complètes
- [x] 3 Quêtes complètes
- [x] **Chat NPC avec OpenAI GPT-4o** - `/api/npc/chat`
- [x] **Endpoint avatar** - `/api/player/avatar`
- [x] Système de joueur

### ✅ Frontend - Modifications récentes (25 fév 2026)
- [x] **Nouvelle carte de bureau** uploadée (plan bureaux app.png)
- [x] **Carte carrée** (largeur = largeur écran)
- [x] **Joystick supprimé** - Déplacement par drag du marker
- [x] **Chat modal avec NPCs** alimenté par LLM OpenAI
- [x] **Changement d'avatar** (caméra + galerie via expo-image-picker)
- [x] NPCs repositionnés sur la nouvelle carte

### 🟡 En cours / À vérifier
- Header "NOVA Corp" + boutons Quêtes/Stats (affichage à vérifier sur mobile natif)

## API Endpoints clés

### NPC Chat (NOUVEAU)
- `POST /api/npc/chat`
  - Body: `{"npc_id": "NPC_MARC_SENIOR", "message": "Salut!", "chat_history": []}`
  - Response: `{"response": "...", "npc_id": "..."}`

### Avatar (NOUVEAU)
- `PUT /api/player/avatar`
  - Body: `{"avatar_url": "file://..."}`

## 3rd Party Integrations
- **OpenAI GPT-4o** - Chat NPC intelligent (clé API configurée)
- **expo-image-picker** - Upload avatar (caméra + galerie)

## Date de mise à jour
25 février 2026
