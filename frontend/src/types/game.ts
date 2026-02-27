// Game Types

export interface PlayerStats {
  communication: number;
  leadership: number;
  resilience: number;
  influence: number;
  organisation: number;
  relationnel: number;
  analyse: number;
  adaptabilite: number;
}

export interface ReputationMetrics {
  reputation_internal: number;
  credibility_managerial: number;
  trust_social: number;
}

export interface NPCRelationship {
  npc_id: string;
  relationship_score: number;
  trust: number;
  respect: number;
  affinity: number;
  hidden_grudge: number;
  interaction_count: number;
  last_interaction: string | null;
}

export interface QuestProgress {
  quest_id: string;
  status: 'not_started' | 'in_progress' | 'completed';
  current_state: string | null;
  choices_made: string[];
  started_at?: string;
  completed_at?: string | null;
}

export interface InventoryItem {
  item_id: string;
  qty: number;
  name: string;
  description: string;
}

export interface Badge {
  badge_id: string;
  name: string;
  description: string;
}

export interface Player {
  id: string;
  user_id: string;
  avatar_name: string;
  selected_avatar?: string;
  avatar_url?: string;
  level: number;
  xp: number;
  xp_to_next_level: number;
  stats: PlayerStats;
  reputation: ReputationMetrics;
  stress: number;
  talents: string[];
  inventory: InventoryItem[];
  badges: Badge[];
  current_day: number;
  current_chapter: number;
  relationships: NPCRelationship[];
  quest_progress: QuestProgress[];
  created_at: string;
  updated_at: string;
}

export interface NPC {
  npc_id: string;
  name: string;
  role: string;
  location: string;
  personality_tags: string[];
  dominant_skills: string[];
  fragilities: string[];
  personality_coefficients: {
    dominance_sensitivity: number;
    empathy_receptivity: number;
    authority_resistance: number;
    ego_level: number;
  };
  avatar_color: string;
}

export interface DialogueLine {
  speaker: string;
  text: string;
  emote?: string;
}

export interface ChoiceEffect {
  type: 'STAT_DELTA' | 'RELATION_DELTA' | 'REPUTATION_DELTA' | 'STRESS_DELTA';
  stat?: string;
  delta?: number;
  npc_id?: string;
  metric?: string;
}

export interface ChoiceCondition {
  type: 'STAT_MIN' | 'HAS_TALENT';
  stat?: string;
  value?: number;
  talent_id?: string;
}

export interface Choice {
  id: string;
  label: string;
  conditions: ChoiceCondition[];
  effects: ChoiceEffect[];
  next_state: string;
  feedback: string;
}

export interface QuestState {
  id: string;
  type: 'TRIGGER' | 'DIALOGUE_SCENE' | 'CHOICE' | 'RESOLUTION';
  dialogue?: DialogueLine[];
  prompt?: string;
  choices?: Choice[];
  participants?: { npc_id: string; role: string }[];
  transitions?: { condition: { type: string }; to: string }[];
  rewards?: {
    xp: number;
    items: InventoryItem[];
    badges: Badge[];
  };
  debrief?: {
    headline: string;
    skills_touched: { skill_id: string; label: string; level_hint: string }[];
    next_tip: string;
  };
  next_quest_id?: string;
}

export interface Quest {
  quest_id: string;
  version: string;
  title: string;
  chapter: number;
  summary: string;
  quest_giver_npc_id: string;
  primary_npc_ids: string[];
  location: {
    map_id: string;
    required_room_id: string;
    trigger_zone_id: string;
  };
  objectives: { id: string; type: string; target: string; text: string }[];
  tags: string[];
  recommended_stats: Record<string, number>;
  state_machine: {
    start_state: string;
    states: QuestState[];
  };
}

export interface User {
  id: string;
  email: string;
  username: string;
  role: 'collaborateur' | 'rh';
  created_at: string;
}
