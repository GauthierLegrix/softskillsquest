import { create } from 'zustand';
import { Player, User, NPC, Quest, QuestState } from '../types/game';
import { authAPI, playerAPI, npcAPI, questAPI, saveAPI } from '../services/api';

interface GameState {
  // Auth
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Player
  player: Player | null;
  
  // NPCs
  npcs: NPC[];
  
  // Quests
  availableQuests: Quest[];
  currentQuest: Quest | null;
  currentQuestState: QuestState | null;
  questDialogueIndex: number;
  
  // UI State
  showDebrief: boolean;
  debriefData: any;
  lastChoiceFeedback: string | null;
  
  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, username: string, role?: string, selectedAvatar?: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<boolean>;
  
  createPlayer: (avatarName: string) => Promise<void>;
  loadPlayer: () => Promise<void>;
  refreshPlayer: () => Promise<void>;
  
  loadNPCs: () => Promise<void>;
  getNPCById: (npcId: string) => NPC | undefined;
  
  loadAvailableQuests: () => Promise<void>;
  loadQuest: (questId: string) => Promise<void>;
  startQuest: (questId: string) => Promise<void>;
  advanceDialogue: () => void;
  selectChoice: (choice: any) => Promise<void>;
  completeQuest: () => Promise<void>;
  
  setQuestState: (stateId: string) => void;
  resetDialogueIndex: () => void;
  closeDebrief: () => void;
  
  saveGame: () => Promise<void>;
  loadGame: () => Promise<void>;
}

export const useGameStore = create<GameState>((set, get) => ({
  // Initial state
  user: null,
  isAuthenticated: false,
  isLoading: true,
  player: null,
  npcs: [],
  availableQuests: [],
  currentQuest: null,
  currentQuestState: null,
  questDialogueIndex: 0,
  showDebrief: false,
  debriefData: null,
  lastChoiceFeedback: null,
  
  // Auth actions
  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const data = await authAPI.login(email, password);
      set({ user: data.user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },
  
  register: async (email: string, password: string, username: string, role?: string, selectedAvatar?: string) => {
    set({ isLoading: true });
    try {
      const data = await authAPI.register(email, password, username, role, selectedAvatar);
      set({ user: data.user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },
  
  logout: async () => {
    await authAPI.logout();
    set({ user: null, isAuthenticated: false, player: null });
  },
  
  checkAuth: async () => {
    try {
      const hasToken = await authAPI.checkAuth();
      if (hasToken) {
        const user = await authAPI.getMe();
        set({ user, isAuthenticated: true, isLoading: false });
        return true;
      }
      set({ isLoading: false });
      return false;
    } catch {
      set({ isLoading: false });
      return false;
    }
  },
  
  // Player actions
  createPlayer: async (avatarName) => {
    const player = await playerAPI.create(avatarName);
    set({ player });
  },
  
  loadPlayer: async () => {
    try {
      const player = await playerAPI.get();
      set({ player });
    } catch (error: any) {
      if (error.response?.status === 404) {
        set({ player: null });
      } else {
        throw error;
      }
    }
  },
  
  refreshPlayer: async () => {
    const player = await playerAPI.get();
    set({ player });
  },
  
  // NPC actions
  loadNPCs: async () => {
    const npcs = await npcAPI.getAll();
    set({ npcs });
  },
  
  getNPCById: (npcId) => {
    return get().npcs.find(npc => npc.npc_id === npcId);
  },
  
  // Quest actions
  loadAvailableQuests: async () => {
    const quests = await questAPI.getAvailable();
    set({ availableQuests: quests });
  },
  
  loadQuest: async (questId) => {
    const quest = await questAPI.get(questId);
    const startState = quest.state_machine.states.find(
      (s: QuestState) => s.id === quest.state_machine.start_state
    );
    set({ currentQuest: quest, currentQuestState: startState, questDialogueIndex: 0 });
  },
  
  startQuest: async (questId) => {
    await questAPI.start(questId);
    await get().loadQuest(questId);
  },
  
  advanceDialogue: () => {
    const { currentQuestState, questDialogueIndex } = get();
    if (!currentQuestState?.dialogue) return;
    
    if (questDialogueIndex < currentQuestState.dialogue.length - 1) {
      set({ questDialogueIndex: questDialogueIndex + 1 });
    } else {
      // Move to next state
      const transition = currentQuestState.transitions?.[0];
      if (transition) {
        get().setQuestState(transition.to);
      }
    }
  },
  
  selectChoice: async (choice) => {
    const { currentQuest } = get();
    if (!currentQuest) return;
    
    // Apply effects via API
    await questAPI.applyChoice(currentQuest.quest_id, choice.id, choice.effects);
    
    // Refresh player data
    await get().refreshPlayer();
    
    // Store feedback
    set({ lastChoiceFeedback: choice.feedback });
    
    // Move to next state
    get().setQuestState(choice.next_state);
  },
  
  completeQuest: async () => {
    const { currentQuest } = get();
    if (!currentQuest) return;
    
    const result = await questAPI.complete(currentQuest.quest_id);
    await get().refreshPlayer();
    
    set({ 
      showDebrief: true, 
      debriefData: {
        ...result,
        debrief: result.debrief,
        feedback: get().lastChoiceFeedback
      }
    });
  },
  
  setQuestState: (stateId) => {
    const { currentQuest } = get();
    if (!currentQuest) return;
    
    const newState = currentQuest.state_machine.states.find(s => s.id === stateId);
    set({ currentQuestState: newState, questDialogueIndex: 0 });
  },
  
  resetDialogueIndex: () => set({ questDialogueIndex: 0 }),
  
  closeDebrief: () => set({ showDebrief: false, debriefData: null, lastChoiceFeedback: null }),
  
  // Save/Load
  saveGame: async () => {
    await saveAPI.save();
  },
  
  loadGame: async () => {
    const save = await saveAPI.load();
    set({ player: save.player_profile });
  },
}));
