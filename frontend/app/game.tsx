import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Modal,
  ScrollView,
  Image,
  ImageBackground,
  PanResponder,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Animated,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../src/store/gameStore';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';
import { NPC } from '../src/types/game';
import api from '../src/services/api';
import { PointsToast } from '../src/components/PointsToast';
import { QuestObjectiveTracker } from '../src/components/QuestObjectiveTracker';
import { DebriefModal } from '../src/components/DebriefModal';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Map dimensions based on actual image (947 x 1850)
const MAP_ASPECT_RATIO = 947 / 1850; // ~0.51
const MAP_WIDTH = SCREEN_WIDTH;
const MAP_HEIGHT = MAP_WIDTH / MAP_ASPECT_RATIO;
const HEADER_HEIGHT = 96; // Height of the HUD header (paddingTop 48 + avatar 38 + paddingBottom 8 + border 2)
const BOTTOM_PANEL_HEIGHT = 120; // Space reserved for the NPC info panel

// Position map directly below header
const MAP_TOP = HEADER_HEIGHT;

// Skill icons mapping
const SKILL_ICONS: Record<string, string> = {
  'communication': 'chatbubbles',
  'leadership': 'people',
  'resilience': 'shield-checkmark',
  'influence': 'megaphone',
  'organisation': 'calendar',
  'relationnel': 'heart',
  'analyse': 'analytics',
  'adaptabilite': 'sync',
};

// Skill labels in French
const SKILL_LABELS: Record<string, string> = {
  'communication': 'Communication',
  'leadership': 'Leadership',
  'resilience': 'Résilience',
  'influence': 'Influence',
  'organisation': 'Organisation',
  'relationnel': 'Relationnel',
  'analyse': 'Analyse',
  'adaptabilite': 'Adaptabilité',
};

// NPC sprite mapping
const NPC_SPRITES: Record<string, any> = {
  'NPC_THOMAS_CEO': require('../assets/images/npcs/thomas_ceo.png'),
  'NPC_SARAH_MANAGER': require('../assets/images/npcs/sarah_manager.png'),
  'NPC_MARC_SENIOR': require('../assets/images/npcs/marc_senior.png'),
  'NPC_AMINA_RH': require('../assets/images/npcs/amina_rh.png'),
  'NPC_JULIEN_JUNIOR': require('../assets/images/npcs/julien_junior.png'),
  'NPC_CLARA_COMM': require('../assets/images/npcs/clara_comm.png'),
  'NPC_HUGO_IT': require('../assets/images/npcs/hugo_it.png'),
  'NPC_LEA_COMMERCIAL': require('../assets/images/npcs/lea_commercial.png'),
  'NPC_ANTOINE_FINANCE': require('../assets/images/npcs/antoine_finance.png'),
  'NPC_SOFIA_CONSULTANT': require('../assets/images/npcs/sofia_consultant.png'),
  'NPC_LUCAS_DISCRET': require('../assets/images/npcs/lucas_discret.png'),
  'NPC_EMMA_BIENETRE': require('../assets/images/npcs/emma_bienetre.png'),
};

// NPC Face avatars mapping (front view for NPC card)
const NPC_FACES: Record<string, any> = {
  'NPC_THOMAS_CEO': require('../assets/images/npc_faces/Thomas.png'),
  'NPC_SARAH_MANAGER': require('../assets/images/npc_faces/Sarah.png'),
  'NPC_MARC_SENIOR': require('../assets/images/npc_faces/Marc.png'),
  'NPC_AMINA_RH': require('../assets/images/npc_faces/Amina.png'),
  'NPC_JULIEN_JUNIOR': require('../assets/images/npc_faces/Julien.png'),
  'NPC_CLARA_COMM': require('../assets/images/npc_faces/Clara.png'),
  'NPC_HUGO_IT': require('../assets/images/npc_faces/Hugo.png'),
  'NPC_LEA_COMMERCIAL': require('../assets/images/npc_faces/Lea.png'),
  'NPC_ANTOINE_FINANCE': require('../assets/images/npc_faces/Antoine.png'),
  'NPC_SOFIA_CONSULTANT': require('../assets/images/npc_faces/Sofia.png'),
  'NPC_LUCAS_DISCRET': require('../assets/images/npc_faces/Lucas.png'),
  'NPC_EMMA_BIENETRE': require('../assets/images/npc_faces/Emma.png'),
};

// Player avatar sprite mapping
const PLAYER_AVATARS: Record<string, any> = {
  'homme_1': require('../assets/images/player_avatars/homme_1.png'),
  'homme_2': require('../assets/images/player_avatars/homme_2.png'),
  'homme_3': require('../assets/images/player_avatars/homme_3.png'),
  'homme_4': require('../assets/images/player_avatars/homme_4.png'),
  'femme_1': require('../assets/images/player_avatars/femme_1.png'),
  'femme_2': require('../assets/images/player_avatars/femme_2.png'),
  'femme_3': require('../assets/images/player_avatars/femme_3.png'),
  'femme_4': require('../assets/images/player_avatars/femme_4.png'),
};

// Room zones on the map (relative 0-1 coordinates)
// Based on NPC positions in each area
const ROOM_ZONES: Record<string, { minX: number; maxX: number; minY: number; maxY: number }> = {
  'salle_reunion': { minX: 0.63, maxX: 0.96, minY: 0.30, maxY: 0.60 }, // Salle de réunion
  'bureau_entree': { minX: 0.61, maxX: 0.96, minY: 0.62, maxY: 0.73 }, // Bureau de l'entrée
  'bureau_rh': { minX: 0.63, maxX: 0.96, minY: 0.17, maxY: 0.28 }, // Bureau RH
  'bureau_manager': { minX: 0.63, maxX: 0.96, minY: 0.03, maxY: 0.15 }, // Bureau manager
  'open_space': { minX: 0.01, maxX: 0.41, minY: 0.01, maxY: 0.41 }, // Open space
  'salle_repos': { minX: 0.01, maxX: 0.46, minY: 0.43, maxY: 0.73 }, // Salle de repos
};

// NPC positions per quest (relative 0-1)
// Legend: 1=CEO Thomas, 2=Emma, 3=Lucas, 4=Hugo, 5=Amina, 6=Sofia, 7=Sarah, 8=Marc, 9=Léa, 10=Clara, 11=Antoine, 12=Julien
// Positions are used AFTER the quest is completed
const NPC_POSITIONS_BY_QUEST: Record<string, Record<string, { x: number; y: number; room: string }>> = {
  // Par défaut - Aucune quête faite
  'DEFAULT': {
    'NPC_THOMAS_CEO': { x: 0.12, y: 0.65, room: 'Salle de Repos' },
    'NPC_EMMA_BIENETRE': { x: 0.23, y: 0.63, room: 'Salle de Repos' },
    'NPC_LUCAS_DISCRET': { x: 0.15, y: 0.26, room: 'Open Space' },
    'NPC_HUGO_IT': { x: 0.16, y: 0.13, room: 'Open Space' },
    'NPC_AMINA_RH': { x: 0.69, y: 0.21, room: 'Bureau RH' },
    'NPC_SOFIA_CONSULTANT': { x: 0.55, y: 0.23, room: 'Couloir' },
    'NPC_SARAH_MANAGER': { x: 0.79, y: 0.56, room: 'Salle de Réunion' },
    'NPC_MARC_SENIOR': { x: 0.89, y: 0.48, room: 'Salle de Réunion' },
    'NPC_LEA_COMMERCIAL': { x: 0.89, y: 0.52, room: 'Salle de Réunion' },
    'NPC_CLARA_COMM': { x: 0.68, y: 0.48, room: 'Salle de Réunion' },
    'NPC_ANTOINE_FINANCE': { x: 0.82, y: 0.67, room: 'Bureau' },
    'NPC_JULIEN_JUNIOR': { x: 0.68, y: 0.52, room: 'Salle de Réunion' },
  },
  // Après Quest 1 - Réunion tendue faite
  'Q001_REUNION_TENDUE': {
    'NPC_THOMAS_CEO': { x: 0.74, y: 0.67, room: 'Bureau' },
    'NPC_EMMA_BIENETRE': { x: 0.52, y: 0.41, room: 'Couloir' },
    'NPC_LUCAS_DISCRET': { x: 0.15, y: 0.26, room: 'Open Space' },
    'NPC_HUGO_IT': { x: 0.16, y: 0.13, room: 'Open Space' },
    'NPC_AMINA_RH': { x: 0.79, y: 0.21, room: 'Bureau RH' },
    'NPC_SOFIA_CONSULTANT': { x: 0.67, y: 0.23, room: 'Bureau RH' },
    'NPC_SARAH_MANAGER': { x: 0.70, y: 0.06, room: 'Bureau Manager' },
    'NPC_MARC_SENIOR': { x: 0.28, y: 0.04, room: 'Open Space' },
    'NPC_LEA_COMMERCIAL': { x: 0.36, y: 0.04, room: 'Open Space' },
    'NPC_CLARA_COMM': { x: 0.66, y: 0.71, room: 'Entrée' },
    'NPC_ANTOINE_FINANCE': { x: 0.82, y: 0.67, room: 'Bureau' },
    'NPC_JULIEN_JUNIOR': { x: 0.28, y: 0.39, room: 'Open Space' },
  },
  // Après Quest 2 - Deadline impossible faite
  'Q002_DEADLINE_IMPOSSIBLE': {
    'NPC_THOMAS_CEO': { x: 0.88, y: 0.66, room: 'Bureau' },
    'NPC_EMMA_BIENETRE': { x: 0.37, y: 0.68, room: 'Salle de Repos' },
    'NPC_LUCAS_DISCRET': { x: 0.21, y: 0.59, room: 'Salle de Repos' },
    'NPC_HUGO_IT': { x: 0.16, y: 0.13, room: 'Open Space' },
    'NPC_AMINA_RH': { x: 0.79, y: 0.21, room: 'Bureau RH' },
    'NPC_SOFIA_CONSULTANT': { x: 0.33, y: 0.46, room: 'Couloir' },
    'NPC_SARAH_MANAGER': { x: 0.79, y: 0.05, room: 'Bureau Manager' },
    'NPC_MARC_SENIOR': { x: 0.15, y: 0.65, room: 'Salle de Repos' },
    'NPC_LEA_COMMERCIAL': { x: 0.29, y: 0.19, room: 'Open Space' },
    'NPC_CLARA_COMM': { x: 0.11, y: 0.52, room: 'Salle de Repos' },
    'NPC_ANTOINE_FINANCE': { x: 0.82, y: 0.67, room: 'Bureau' },
    'NPC_JULIEN_JUNIOR': { x: 0.22, y: 0.64, room: 'Salle de Repos' },
  },
  // Après Quest 3 - Conflit équipe faite
  'Q003_CONFLIT_EQUIPE': {
    'NPC_THOMAS_CEO': { x: 0.77, y: 0.38, room: 'Salle de Réunion' },
    'NPC_EMMA_BIENETRE': { x: 0.67, y: 0.47, room: 'Salle de Réunion' },
    'NPC_LUCAS_DISCRET': { x: 0.67, y: 0.50, room: 'Salle de Réunion' },
    'NPC_HUGO_IT': { x: 0.87, y: 0.44, room: 'Salle de Réunion' },
    'NPC_AMINA_RH': { x: 0.88, y: 0.47, room: 'Salle de Réunion' },
    'NPC_SOFIA_CONSULTANT': { x: 0.88, y: 0.55, room: 'Salle de Réunion' },
    'NPC_SARAH_MANAGER': { x: 0.78, y: 0.57, room: 'Salle de Réunion' },
    'NPC_MARC_SENIOR': { x: 0.68, y: 0.44, room: 'Salle de Réunion' },
    'NPC_LEA_COMMERCIAL': { x: 0.68, y: 0.41, room: 'Salle de Réunion' },
    'NPC_CLARA_COMM': { x: 0.88, y: 0.40, room: 'Salle de Réunion' },
    'NPC_ANTOINE_FINANCE': { x: 0.67, y: 0.54, room: 'Salle de Réunion' },
    'NPC_JULIEN_JUNIOR': { x: 0.88, y: 0.51, room: 'Salle de Réunion' },
  },
};

// Default positions (used when no quest is completed)
const DEFAULT_NPC_POSITIONS: Record<string, { x: number; y: number; room: string }> = 
  NPC_POSITIONS_BY_QUEST['DEFAULT'];

export default function GameScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ 
    startInteractiveQuest?: string; 
    questData?: string;
    continueInteractiveQuest?: string;
    objectiveCompleted?: string;
    advanceToNextObjective?: string;
    questId?: string;
    restorePosX?: string;
    restorePosY?: string;
  }>();
  const { player, npcs, loadNPCs, loadPlayer } = useGameStore();
  
  // Player position state (0-1 range)
  const [playerPos, setPlayerPos] = useState({ x: 0.50, y: 0.70 });
  const playerPosRef = useRef({ x: 0.50, y: 0.70 });
  
  // NPC interaction state
  const [selectedNPC, setSelectedNPC] = useState<NPC | null>(null);
  const [showNPCModal, setShowNPCModal] = useState(false);
  const [nearbyNPC, setNearbyNPC] = useState<NPC | null>(null);
  
  // Chat state
  const [showChatModal, setShowChatModal] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{role: 'user' | 'assistant', content: string}>>([]);
  const [chatInput, setChatInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const chatScrollRef = useRef<ScrollView>(null);

  // Editor mode state
  const [editorMode, setEditorMode] = useState(false);
  const [editablePositions, setEditablePositions] = useState<Record<string, { x: number; y: number }>>({});
  const [showCoordinatesPanel, setShowCoordinatesPanel] = useState(false);

  // Challenge state
  const [activeChallenge, setActiveChallenge] = useState<any>(null);
  const [challengeTimer, setChallengeTimer] = useState<number | null>(null);
  const [challengeStatus, setChallengeStatus] = useState<'idle' | 'active' | 'success' | 'failed'>('idle');
  const challengeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [showChallengeBubble, setShowChallengeBubble] = useState(false);

  // Quest bubble state
  const [showQuestBubble, setShowQuestBubble] = useState(true);

  // NPC bubble close state
  const [hideNpcBubble, setHideNpcBubble] = useState(false);

  // Career info for HUD
  const [careerInfo, setCareerInfo] = useState<any>(null);

  // NPC Card modal (opens when clicking on NPC)
  const [selectedNpcForCard, setSelectedNpcForCard] = useState<NPC | null>(null);

  // Welcome Back Modal state
  const [showWelcomeBack, setShowWelcomeBack] = useState(false);
  const [welcomeBackData, setWelcomeBackData] = useState<any>(null);

  // Key Skills dropdown state
  const [showKeySkillsDropdown, setShowKeySkillsDropdown] = useState(false);

  // Interactive Quest Objectives state
  const [activeQuestData, setActiveQuestData] = useState<any>(null);
  const [currentObjectiveIndex, setCurrentObjectiveIndex] = useState(0);
  const [showObjectiveTracker, setShowObjectiveTracker] = useState(false);
  const [showMarkerBubble, setShowMarkerBubble] = useState(false);
  const [waitingForDialogue, setWaitingForDialogue] = useState(false);
  const [dialogueCountdown, setDialogueCountdown] = useState(0);
  const markerPulseAnim = useRef(new Animated.Value(1)).current;
  
  // Chat with NPC objective tracking (for CHAT_WITH_NPC type)
  const [chatMessageCount, setChatMessageCount] = useState(0);
  const chatMessageCountRef = useRef(0);

  // Points Toast state
  const [showPointsToast, setShowPointsToast] = useState(false);
  const [toastPoints, setToastPoints] = useState(0);
  const [toastType, setToastType] = useState<'promotion' | 'xp' | 'stat'>('promotion');
  const [toastLabel, setToastLabel] = useState<string | undefined>(undefined);

  // Quest Result Modal state
  const [showQuestResultModal, setShowQuestResultModal] = useState(false);
  const [questResult, setQuestResult] = useState<any>(null);

  // Helper to show points toast
  const showToast = (points: number, type: 'promotion' | 'xp' | 'stat', label?: string) => {
    setToastPoints(points);
    setToastType(type);
    setToastLabel(label);
    setShowPointsToast(true);
  };

  // Get NPC positions based on completed quests
  // Positions change AFTER a quest is completed
  const currentPositionKey = useMemo((): string => {
    if (!player?.quest_progress) {
      console.log('No quest_progress, using DEFAULT');
      return 'DEFAULT';
    }
    
    const completedQuests = player.quest_progress.filter(qp => qp.status === 'completed');
    const completedQuestIds = completedQuests.map(qp => qp.quest_id);
    
    console.log('=== POSITION DEBUG ===');
    console.log('Quest progress:', JSON.stringify(player.quest_progress));
    console.log('Completed quest IDs:', completedQuestIds);
    
    // Check which positions to use based on the LAST completed quest
    if (completedQuestIds.includes('Q003_CONFLIT_EQUIPE')) {
      console.log('Q3 done → Using Q003_CONFLIT_EQUIPE positions');
      return 'Q003_CONFLIT_EQUIPE';
    } else if (completedQuestIds.includes('Q002_DEADLINE_IMPOSSIBLE')) {
      console.log('Q2 done → Using Q002_DEADLINE_IMPOSSIBLE positions');
      return 'Q002_DEADLINE_IMPOSSIBLE';
    } else if (completedQuestIds.includes('Q001_REUNION_TENDUE')) {
      console.log('Q1 done → Using Q001_REUNION_TENDUE positions');
      return 'Q001_REUNION_TENDUE';
    } else {
      console.log('No quests done → Using DEFAULT positions');
      return 'DEFAULT';
    }
  }, [player?.quest_progress]);

  // Get NPC positions based on completed quests
  const npcPositions = useMemo((): Record<string, { x: number; y: number; room: string }> => {
    console.log('currentPositionKey:', currentPositionKey);
    console.log('Thomas position:', NPC_POSITIONS_BY_QUEST[currentPositionKey]?.['NPC_THOMAS_CEO']);
    if (NPC_POSITIONS_BY_QUEST[currentPositionKey]) {
      return NPC_POSITIONS_BY_QUEST[currentPositionKey];
    }
    return DEFAULT_NPC_POSITIONS;
  }, [currentPositionKey]);

  useEffect(() => {
    loadNPCs();
    loadPlayer();
    checkWelcomeBack();
  }, []);

  // Check welcome back bonus
  const checkWelcomeBack = async () => {
    try {
      const response = await api.post('/player/check-welcome-back');
      if (response.data.is_returning && response.data.bonus_awarded) {
        setWelcomeBackData(response.data);
        setShowWelcomeBack(true);
        // Reload player to get updated stats
        loadPlayer();
      }
    } catch (error) {
      console.log('Welcome back check failed:', error);
    }
  };

  // Load career info for HUD - moved outside useEffect to be accessible
  const loadCareerInfo = async () => {
    try {
      const response = await api.get('/career');
      setCareerInfo(response.data);
    } catch (error) {
      console.log('Career info not available');
    }
  };

  // Trigger career info load on player changes
  useEffect(() => {
    loadCareerInfo();
  }, [player?.xp, player?.level]);

  // Initialize interactive quest from navigation params
  useEffect(() => {
    if (params.startInteractiveQuest && params.questData) {
      try {
        const questData = JSON.parse(params.questData);
        console.log('Starting interactive quest:', questData.quest_id);
        startInteractiveQuest(questData);
      } catch (error) {
        console.error('Error parsing quest data:', error);
      }
    }
  }, [params.startInteractiveQuest, params.questData]);

  // Continue interactive quest after returning from dialogue
  useEffect(() => {
    if (params.continueInteractiveQuest === 'true' && params.advanceToNextObjective === 'true') {
      console.log('Continuing interactive quest after dialogue');
      
      // Restore player position if provided
      if (params.restorePosX && params.restorePosY) {
        const restoredPos = {
          x: parseFloat(params.restorePosX),
          y: parseFloat(params.restorePosY)
        };
        console.log('Restoring player position:', restoredPos);
        setPlayerPos(restoredPos);
        playerPosRef.current = restoredPos;
      }
      
      const loadAndContinueQuest = async () => {
        try {
          // Get the questId from params or default to active quest
          const targetQuestId = params.questId as string;
          
          const response = await api.get('/quests');
          const quest = response.data.find((q: any) => q.quest_id === targetQuestId);
          
          if (quest) {
            console.log('Quest data restored:', quest.quest_id);
            setActiveQuestData(quest);
            
            // Find current objective index based on DIALOGUE_CHOICE
            const dialogueIndex = quest.objectives?.findIndex((obj: any) => obj.type === 'DIALOGUE_CHOICE');
            if (dialogueIndex !== undefined && dialogueIndex >= 0) {
              const nextIndex = dialogueIndex + 1;
              console.log('Advancing to objective index:', nextIndex);
              setCurrentObjectiveIndex(nextIndex);
              
              // Check next objective type
              const nextObjective = quest.objectives?.[nextIndex];
              if (nextObjective) {
                console.log('Next objective type:', nextObjective.type);
                // Player stays at current position - no teleportation needed
                // They need to move themselves to complete the next objective
              }
            }
            
            setShowQuestBubble(true);
            setShowObjectiveTracker(true);
          }
        } catch (error) {
          console.error('Error loading quest data:', error);
        }
      };
      
      loadAndContinueQuest();
    }
    // Legacy support for old params - also no teleportation
    else if (params.continueInteractiveQuest === 'true' && params.objectiveCompleted === '3') {
      console.log('Legacy: Continuing Quest 1 after dialogue - objective 3 completed');
      setCurrentObjectiveIndex(3);
      setShowQuestBubble(true);
      setShowObjectiveTracker(true);
      // Player stays at current position - no teleportation
      
      const loadQuestData = async () => {
        try {
          const response = await api.get('/quests');
          const quest = response.data.find((q: any) => q.quest_id === 'Q001_REUNION_TENDUE');
          if (quest) {
            setActiveQuestData(quest);
          }
        } catch (error) {
          console.error('Error loading quest data:', error);
        }
      };
      loadQuestData();
    }
  }, [params.continueInteractiveQuest, params.advanceToNextObjective, params.questId, params.objectiveCompleted, params.restorePosX, params.restorePosY]);

  // Challenge detection - Check if a challenge should start when quests are completed
  useEffect(() => {
    const checkAndStartChallenge = async () => {
      if (!player?.quest_progress || activeChallenge || challengeStatus !== 'idle') return;
      
      const completedQuests = player.quest_progress
        .filter(qp => qp.status === 'completed')
        .map(qp => qp.quest_id);
      
      // Check challenge progress to see if already done
      const challengeProgress = player.challenge_progress || [];
      
      // Challenge 1 has been removed - skip directly to Challenge 2
      
      // Challenge 2: Quest 1 completed -> Negotiate with Finance
      if (completedQuests.includes('Q001_REUNION_TENDUE')) {
        const ch2Progress = challengeProgress.find((cp: any) => cp.challenge_id === 'CH002_NEGOCIATION_PLV');
        if (!ch2Progress || (ch2Progress.status !== 'completed' && ch2Progress.status !== 'failed')) {
          // Start Challenge 2 (conversation-based, no timer)
          console.log('Starting Challenge 2: Negotiate PLV');
          setActiveChallenge({
            challenge_id: 'CH002_NEGOCIATION_PLV',
            title: 'Négociation PLV',
            type: 'conversation',
            target_npc_id: 'NPC_ANTOINE_FINANCE',
            target_name: 'Antoine (Contrôle financier)',
            min_messages: 3,
            success_keyword: 'je valide'
          });
          setChallengeStatus('active');
          
          try {
            await api.post('/challenges/CH002_NEGOCIATION_PLV/start');
          } catch (e) {
            console.log('Challenge already started or error:', e);
          }
          return;
        }
      }
    };
    
    checkAndStartChallenge();
  }, [player?.quest_progress, player?.challenge_progress, activeChallenge, challengeStatus]);

  // Timer countdown for Challenge 1
  useEffect(() => {
    if (challengeStatus === 'active' && activeChallenge?.type === 'timer' && challengeTimer !== null) {
      if (challengeTimer <= 0) {
        // Time's up - fail the challenge
        handleChallengeFailure();
        return;
      }
      
      challengeTimerRef.current = setTimeout(() => {
        setChallengeTimer(prev => (prev !== null ? prev - 1 : null));
      }, 1000);
      
      return () => {
        if (challengeTimerRef.current) {
          clearTimeout(challengeTimerRef.current);
        }
      };
    }
  }, [challengeTimer, challengeStatus, activeChallenge]);

  // Check if player reached target NPC for timer challenge
  useEffect(() => {
    if (challengeStatus === 'active' && activeChallenge?.type === 'timer' && nearbyNPC) {
      if (nearbyNPC.npc_id === activeChallenge.target_npc_id) {
        // Success! Player reached the target in time
        handleChallengeSuccess();
      }
    }
  }, [nearbyNPC, challengeStatus, activeChallenge]);

  // Reset NPC bubble visibility when NPC changes
  useEffect(() => {
    if (nearbyNPC) {
      setHideNpcBubble(false);
    }
  }, [nearbyNPC?.npc_id]);

  // Get current active quest info for quest bubble
  const currentQuestInfo = useMemo(() => {
    // Define quest info with associated NPCs and target rooms
    const questsInfo: Record<string, { 
      title: string; 
      instruction: string;
      firstObjective: string; // Shown in the bottom bubble
      targetNpcs: string[];
      targetRoom?: string; // If quest objective is to go to a room
    }> = {
      'Q001_REUNION_TENDUE': {
        title: 'Réunion tendue',
        instruction: 'Rejoins la salle de réunion et écoute Sarah',
        firstObjective: 'Rejoins la salle de réunion.',
        targetNpcs: ['NPC_SARAH_MANAGER'],
        targetRoom: 'salle_reunion'
      },
      'Q002_DEADLINE_IMPOSSIBLE': {
        title: 'Deadline impossible',
        instruction: 'Parle à ton manager pour comprendre la situation',
        firstObjective: 'Parle à Sarah.',
        targetNpcs: ['NPC_SARAH_MANAGER', 'NPC_THOMAS_CEO']
      },
      'Q003_CONFLIT_EQUIPE': {
        title: 'Conflit d\'équipe',
        instruction: 'Enquête auprès de tes collègues sur le conflit',
        firstObjective: 'Enquête auprès de Lucas, Emma ou Julien.',
        targetNpcs: ['NPC_LUCAS_DISCRET', 'NPC_EMMA_BIENETRE', 'NPC_JULIEN_JUNIOR']
      }
    };
    
    const questProgress = player?.quest_progress || [];
    
    // First check for in_progress quest
    const activeQuestProgress = questProgress.find(qp => qp.status === 'in_progress');
    if (activeQuestProgress && questsInfo[activeQuestProgress.quest_id]) {
      const questInfo = questsInfo[activeQuestProgress.quest_id];
      return {
        questId: activeQuestProgress.quest_id,
        title: questInfo.title,
        instruction: questInfo.firstObjective, // Use first objective for bubble
        targetNpcs: questInfo.targetNpcs,
        targetRoom: questInfo.targetRoom,
        status: 'in_progress'
      };
    }
    
    // Check for next available quest (not_started or not in progress list)
    const questOrder = ['Q001_REUNION_TENDUE', 'Q002_DEADLINE_IMPOSSIBLE', 'Q003_CONFLIT_EQUIPE'];
    const completedQuests = questProgress
      .filter(qp => qp.status === 'completed')
      .map(qp => qp.quest_id);
    
    for (const questId of questOrder) {
      if (!completedQuests.includes(questId)) {
        const questInfo = questsInfo[questId];
        // Quest not completed - show it as available
        return {
          questId: questId,
          title: questInfo.title,
          instruction: questInfo.firstObjective, // Use first objective
          targetNpcs: questInfo.targetNpcs,
          targetRoom: questInfo.targetRoom,
          status: 'available'
        };
      }
    }
    
    // All quests completed
    return null;
  }, [player?.quest_progress]);

  // Check if nearby NPC is related to current quest
  const isNpcQuestRelated = useMemo(() => {
    if (!nearbyNPC || !currentQuestInfo) return false;
    return currentQuestInfo.targetNpcs?.includes(nearbyNPC.npc_id) || false;
  }, [nearbyNPC, currentQuestInfo]);

  // Check if nearby NPC is related to active challenge
  const isNpcChallengeRelated = useMemo(() => {
    if (!nearbyNPC || !activeChallenge || challengeStatus !== 'active') return false;
    return activeChallenge.target_npc_id === nearbyNPC.npc_id;
  }, [nearbyNPC, activeChallenge, challengeStatus]);

  // Check if player is in target room - using state instead of useMemo for reactivity
  const [currentRoom, setCurrentRoom] = useState<string | null>(null);
  
  useEffect(() => {
    let foundRoom: string | null = null;
    for (const [roomId, zone] of Object.entries(ROOM_ZONES)) {
      if (playerPos.x >= zone.minX && playerPos.x <= zone.maxX &&
          playerPos.y >= zone.minY && playerPos.y <= zone.maxY) {
        foundRoom = roomId;
        break;
      }
    }
    if (foundRoom !== currentRoom) {
      console.log(`Room changed: ${currentRoom} -> ${foundRoom} (player pos: ${playerPos.x.toFixed(2)}, ${playerPos.y.toFixed(2)})`);
      setCurrentRoom(foundRoom);
    }
  }, [playerPos.x, playerPos.y]);

  // Track if we already triggered the room-based action to avoid repeated triggers
  const roomTriggerRef = useRef<string | null>(null);

  // Removed: Auto-open quest when player enters target room
  // The new interactive quest system handles room detection via objectives

  // Handle challenge success
  const handleChallengeSuccess = async () => {
    if (challengeTimerRef.current) {
      clearTimeout(challengeTimerRef.current);
    }
    setChallengeStatus('success');
    
    try {
      const response = await api.post(`/challenges/${activeChallenge.challenge_id}/complete`);
      
      // Show promotion points toast
      if (response.data.promotion_points_gained) {
        showToast(response.data.promotion_points_gained, 'promotion', 'Points Carrière');
      }
      
      Alert.alert(
        '🎉 Défi réussi !',
        `+${response.data.xp_gained} XP\n+${response.data.promotion_points_gained || 5} pts carrière\n${Object.entries(response.data.stats_gained).map(([k, v]) => `+${v} ${k}`).join('\n')}`,
        [{ text: 'Super !', onPress: () => {
          setActiveChallenge(null);
          setChallengeTimer(null);
          setChallengeStatus('idle');
          loadPlayer(); // Reload player to update stats
          loadCareerInfo(); // Reload career info
        }}]
      );
    } catch (e) {
      console.error('Error completing challenge:', e);
    }
  };

  // Handle challenge failure
  const handleChallengeFailure = async () => {
    if (challengeTimerRef.current) {
      clearTimeout(challengeTimerRef.current);
    }
    setChallengeStatus('failed');
    
    try {
      const response = await api.post(`/challenges/${activeChallenge.challenge_id}/fail`);
      
      // Show promotion points toast (negative)
      if (response.data.promotion_points_lost) {
        showToast(-response.data.promotion_points_lost, 'promotion', 'Points Carrière');
      }
      
      Alert.alert(
        '😔 Défi échoué',
        `-${response.data.promotion_points_lost || 2} pts carrière\n${Object.entries(response.data.stats_lost).map(([k, v]) => `${v} ${k}`).join('\n')}`,
        [{ text: 'OK', onPress: () => {
          setActiveChallenge(null);
          setChallengeTimer(null);
          setChallengeStatus('idle');
          loadPlayer();
          loadCareerInfo();
        }}]
      );
    } catch (e) {
      console.error('Error failing challenge:', e);
    }
  };

  // Initialize editable positions when entering editor mode
  useEffect(() => {
    if (editorMode) {
      const positions: Record<string, { x: number; y: number }> = {};
      Object.entries(npcPositions).forEach(([npcId, pos]) => {
        positions[npcId] = { x: pos.x, y: pos.y };
      });
      setEditablePositions(positions);
      setShowCoordinatesPanel(true);
    }
  }, [editorMode, npcPositions]);

  // Get positions to display (editable in editor mode, normal otherwise)
  const displayPositions = editorMode ? editablePositions : npcPositions;

  // Handle NPC drag in editor mode
  const handleNpcDrag = (npcId: string, gestureState: any) => {
    const newX = Math.max(0, Math.min(1, gestureState.moveX / MAP_WIDTH));
    const newY = Math.max(0, Math.min(1, (gestureState.moveY - MAP_TOP) / MAP_HEIGHT));
    
    setEditablePositions(prev => ({
      ...prev,
      [npcId]: { x: newX, y: newY }
    }));
  };

  // Generate coordinates text for copying
  const generateCoordinatesText = () => {
    const lines = Object.entries(editablePositions).map(([npcId, pos]) => {
      const npcName = NPC_NAMES[npcId] || npcId;
      return `'${npcId}': { x: ${pos.x.toFixed(2)}, y: ${pos.y.toFixed(2)} }, // ${npcName}`;
    });
    return lines.join('\n');
  };

  // Copy coordinates to clipboard
  const copyCoordinates = async () => {
    const text = generateCoordinatesText();
    console.log('=== COORDINATES FOR QUEST ===');
    console.log(text);
    console.log('=============================');
    Alert.alert(
      'Coordonnées copiées',
      'Les coordonnées ont été affichées dans les logs. Envoyez-moi une capture d\'écran du panneau de coordonnées.',
      [{ text: 'OK' }]
    );
  };

  // NPC Names for display
  const NPC_NAMES: Record<string, string> = {
    'NPC_THOMAS_CEO': '1. Thomas (CEO)',
    'NPC_EMMA_BIENETRE': '2. Emma',
    'NPC_LUCAS_DISCRET': '3. Lucas',
    'NPC_HUGO_IT': '4. Hugo',
    'NPC_AMINA_RH': '5. Amina',
    'NPC_SOFIA_CONSULTANT': '6. Sofia',
    'NPC_SARAH_MANAGER': '7. Sarah',
    'NPC_MARC_SENIOR': '8. Marc',
    'NPC_LEA_COMMERCIAL': '9. Léa',
    'NPC_CLARA_COMM': '10. Clara',
    'NPC_ANTOINE_FINANCE': '11. Antoine',
    'NPC_JULIEN_JUNIOR': '12. Julien',
  };

  // Create PanResponder for each NPC in editor mode
  const createNpcPanResponder = (npcId: string) => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => editorMode,
      onMoveShouldSetPanResponder: () => editorMode,
      onPanResponderMove: (_, gestureState) => {
        if (!editorMode) return;
        const newX = Math.max(0, Math.min(1, gestureState.moveX / MAP_WIDTH));
        const newY = Math.max(0, Math.min(1, (gestureState.moveY - MAP_TOP) / MAP_HEIGHT));
        
        setEditablePositions(prev => ({
          ...prev,
          [npcId]: { x: newX, y: newY }
        }));
      },
      onPanResponderRelease: () => {
        // Position saved automatically via state
      },
    });
  };

  // Ref to store the latest npcs for the PanResponder
  const npcsRef = useRef(npcs);
  useEffect(() => {
    npcsRef.current = npcs;
  }, [npcs]);

  // Ref to store NPC positions for PanResponder
  const npcPositionsRef = useRef(npcPositions);
  useEffect(() => {
    npcPositionsRef.current = npcPositions;
  }, [npcPositions]);

  // Check for nearby NPCs - find the CLOSEST NPC to player
  // Using ref-based approach for stable reference in PanResponder
  const checkNearbyNPCsRef = useRef<(px: number, py: number) => void>(() => {});
  
  checkNearbyNPCsRef.current = (px: number, py: number) => {
    const proximityThreshold = 0.12; // Threshold for detection
    const currentNpcs = npcsRef.current;
    const currentPositions = npcPositionsRef.current;
    
    // If no NPCs loaded yet, don't set any nearby NPC
    if (!currentNpcs || currentNpcs.length === 0) {
      setNearbyNPC(null);
      return;
    }
    
    let closestNpc: typeof currentNpcs[0] | null = null;
    let closestDistance = Infinity;
    
    for (const [npcId, pos] of Object.entries(currentPositions)) {
      if (!pos || typeof pos.x !== 'number' || typeof pos.y !== 'number') {
        continue; // Skip invalid positions
      }
      
      const distance = Math.sqrt(Math.pow(px - pos.x, 2) + Math.pow(py - pos.y, 2));
      if (distance < proximityThreshold && distance < closestDistance) {
        const npc = currentNpcs.find(n => n.npc_id === npcId);
        if (npc) {
          closestNpc = npc;
          closestDistance = distance;
        }
      }
    }
    
    setNearbyNPC(closestNpc);
  };
  
  // Stable wrapper for use in components
  const checkNearbyNPCs = useCallback((px: number, py: number) => {
    checkNearbyNPCsRef.current(px, py);
  }, []);

  // Check if player is in a zone (for quest objectives)
  const isPlayerInZone = useCallback((zone: { x_min: number; x_max: number; y_min: number; y_max: number }) => {
    return playerPos.x >= zone.x_min && playerPos.x <= zone.x_max &&
           playerPos.y >= zone.y_min && playerPos.y <= zone.y_max;
  }, [playerPos]);

  // Check if player is near a marker
  const isPlayerNearMarker = useCallback((marker: { x: number; y: number }) => {
    const distance = Math.sqrt(
      Math.pow(playerPos.x - marker.x, 2) + 
      Math.pow(playerPos.y - marker.y, 2)
    );
    return distance < 0.08; // ~8% of map size proximity
  }, [playerPos]);

  // Complete interactive quest - MUST be declared before validateCurrentObjective
  const completeInteractiveQuest = useCallback(async () => {
    if (!activeQuestData) return;
    
    try {
      const response = await api.post(`/quests/${activeQuestData.quest_id}/complete`, { stress_level: player?.stress || 20 });
      const result = response.data;
      
      // Clear interactive quest state
      setActiveQuestData(null);
      setCurrentObjectiveIndex(0);
      setShowObjectiveTracker(false);
      
      // Show the result modal with all rewards
      setQuestResult(result);
      setShowQuestResultModal(true);
      
      // Reload player data
      loadPlayer();
    } catch (error) {
      console.error('Error completing quest:', error);
      Alert.alert('Erreur', 'Impossible de terminer la quête.');
    }
  }, [activeQuestData, player, loadPlayer]);

  // Handle objective validation
  const validateCurrentObjective = useCallback(() => {
    if (!activeQuestData?.objectives) return;
    
    const objective = activeQuestData.objectives[currentObjectiveIndex];
    if (!objective) return;

    console.log(`validateCurrentObjective: Checking objective ${objective.type} at index ${currentObjectiveIndex}`);
    console.log('Player position:', JSON.stringify(playerPos));

    // Check objective type and validate
    switch (objective.type) {
      case 'GO_TO_ZONE':
        // Get zone from objective or from ROOM_ZONES
        let zone = objective.zone;
        if (!zone && objective.zone_id) {
          const roomZone = ROOM_ZONES[objective.zone_id];
          if (roomZone) {
            zone = { x_min: roomZone.minX, x_max: roomZone.maxX, y_min: roomZone.minY, y_max: roomZone.maxY };
          }
        }
        console.log('GO_TO_ZONE: Final zone =', JSON.stringify(zone));
        if (zone && isPlayerInZone(zone)) {
          console.log('GO_TO_ZONE: Player in zone! Advancing to next objective');
          setCurrentObjectiveIndex(prev => prev + 1);
          showToast(0, 'xp', 'Objectif validé!');
        }
        break;
        
      case 'LEAVE_ZONE':
        // Get zone from objective or from ROOM_ZONES
        let leaveZone = objective.zone;
        if (!leaveZone && objective.zone_id) {
          const roomZone = ROOM_ZONES[objective.zone_id];
          if (roomZone) {
            leaveZone = { x_min: roomZone.minX, x_max: roomZone.maxX, y_min: roomZone.minY, y_max: roomZone.maxY };
          }
        }
        console.log('LEAVE_ZONE: Zone =', JSON.stringify(leaveZone));
        if (leaveZone && !isPlayerInZone(leaveZone)) {
          console.log('LEAVE_ZONE: Player left zone! Advancing...');
          const nextIndex = currentObjectiveIndex + 1;
          // Check if this is the last objective
          if (nextIndex >= activeQuestData.objectives.length) {
            console.log('LEAVE_ZONE: Last objective - completing quest');
            completeInteractiveQuest();
          } else {
            console.log('LEAVE_ZONE: More objectives remaining - advancing');
            setCurrentObjectiveIndex(nextIndex);
            showToast(0, 'xp', 'Objectif validé!');
          }
        }
        break;
        
      case 'GO_TO_MARKER':
        // Player needs to go to a specific marker
        if (objective.marker && isPlayerNearMarker(objective.marker)) {
          console.log('GO_TO_MARKER: Player reached marker! Advancing...');
          const nextIndex = currentObjectiveIndex + 1;
          
          // Check if this marker has a trigger_countdown
          if (objective.trigger_countdown && objective.trigger_countdown > 0) {
            console.log(`GO_TO_MARKER: Starting countdown of ${objective.trigger_countdown}s`);
            setCurrentObjectiveIndex(nextIndex);
            showToast(0, 'xp', 'Objectif validé!');
            
            // Start countdown for next dialogue
            setWaitingForDialogue(true);
            setDialogueCountdown(objective.trigger_countdown);
          } else if (nextIndex >= activeQuestData.objectives.length) {
            console.log('GO_TO_MARKER: Last objective - completing quest');
            completeInteractiveQuest();
          } else {
            setCurrentObjectiveIndex(nextIndex);
            showToast(0, 'xp', 'Objectif validé!');
          }
        }
        break;
        
      case 'INTERACT_MARKER':
        // This is handled by the marker interaction
        if (objective.marker && isPlayerNearMarker(objective.marker)) {
          setShowMarkerBubble(true);
        } else {
          setShowMarkerBubble(false);
        }
        break;
    }
  }, [activeQuestData, currentObjectiveIndex, isPlayerInZone, isPlayerNearMarker, playerPos, completeInteractiveQuest]);

  // Handle marker interaction (launch presentation)
  const handleMarkerInteraction = useCallback(() => {
    if (!activeQuestData?.objectives) return;
    
    const objective = activeQuestData.objectives[currentObjectiveIndex];
    if (objective?.type === 'INTERACT_MARKER') {
      setShowMarkerBubble(false);
      setCurrentObjectiveIndex(prev => prev + 1);
      
      // Start the countdown for dialogue
      const nextObj = activeQuestData.objectives[currentObjectiveIndex + 1];
      if (nextObj?.type === 'DIALOGUE_CHOICE' && nextObj.wait_seconds) {
        setWaitingForDialogue(true);
        setDialogueCountdown(nextObj.wait_seconds);
      }
    }
  }, [activeQuestData, currentObjectiveIndex]);

  // Countdown timer effect
  useEffect(() => {
    if (!waitingForDialogue || dialogueCountdown <= 0) return;
    
    const timer = setTimeout(() => {
      if (dialogueCountdown <= 1) {
        setWaitingForDialogue(false);
        setDialogueCountdown(0);
        // Navigate to quest dialogue after countdown finishes
        // Pass startState to force starting at the dialogue state
        // Also pass player position to restore on return
        if (activeQuestData) {
          router.push({
            pathname: '/quest',
            params: { 
              questId: activeQuestData.quest_id,
              startState: 'S1_INTRO',
              fromInteractive: 'true',
              playerPosX: String(playerPosRef.current.x),
              playerPosY: String(playerPosRef.current.y)
            }
          });
        }
      } else {
        setDialogueCountdown(prev => prev - 1);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [waitingForDialogue, dialogueCountdown, activeQuestData, router]);

  // Complete interactive quest
  const completeInteractiveQuest = useCallback(async () => {
    if (!activeQuestData) return;
    
    try {
      const response = await api.post(`/quests/${activeQuestData.quest_id}/complete`, { stress_level: player?.stress || 20 });
      const result = response.data;
      
      // Clear interactive quest state
      setActiveQuestData(null);
      setCurrentObjectiveIndex(0);
      setShowObjectiveTracker(false);
      
      // Show the result modal with all rewards
      setQuestResult(result);
      setShowQuestResultModal(true);
      
      // Reload player data
      loadPlayer();
    } catch (error) {
      console.error('Error completing quest:', error);
      Alert.alert('Erreur', 'Impossible de terminer la quête.');
    }
  }, [activeQuestData, player, loadPlayer]);

  // Start an interactive quest
  const startInteractiveQuest = useCallback(async (quest: any) => {
    try {
      await api.post(`/quests/${quest.quest_id}/start`);
      setActiveQuestData(quest);
      setCurrentObjectiveIndex(0);
      setShowObjectiveTracker(true);
      loadPlayer();
    } catch (error) {
      console.error('Error starting quest:', error);
    }
  }, [loadPlayer]);

  // Check objectives when player moves
  useEffect(() => {
    if (activeQuestData && currentObjectiveIndex < (activeQuestData.objectives?.length || 0)) {
      validateCurrentObjective();
    }
  }, [playerPos, activeQuestData, currentObjectiveIndex, validateCurrentObjective]);

  // Marker pulse animation
  useEffect(() => {
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(markerPulseAnim, {
          toValue: 1.3,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(markerPulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    pulseAnimation.start();
    return () => pulseAnimation.stop();
  }, [markerPulseAnim]);

  // Player drag responder
  const playerPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gesture) => {
        const newX = Math.max(0.05, Math.min(0.95, playerPosRef.current.x + gesture.dx / MAP_WIDTH));
        const newY = Math.max(0.05, Math.min(0.95, playerPosRef.current.y + gesture.dy / MAP_HEIGHT));
        
        setPlayerPos({ x: newX, y: newY });
        checkNearbyNPCs(newX, newY);
      },
      onPanResponderRelease: (_, gesture) => {
        const newX = Math.max(0.05, Math.min(0.95, playerPosRef.current.x + gesture.dx / MAP_WIDTH));
        const newY = Math.max(0.05, Math.min(0.95, playerPosRef.current.y + gesture.dy / MAP_HEIGHT));
        
        playerPosRef.current = { x: newX, y: newY };
        setPlayerPos({ x: newX, y: newY });
        checkNearbyNPCs(newX, newY);
      },
    })
  ).current;

  // Get relationship with NPC
  const getRelationship = (npcId: string) => {
    return player?.relationships.find(r => r.npc_id === npcId);
  };

  const getRelationLabel = (score: number) => {
    if (score >= 81) return 'Mentor';
    if (score >= 50) return 'Allié';
    if (score >= 20) return 'Coopératif';
    if (score >= -19) return 'Neutre';
    if (score >= -49) return 'Méfiant';
    return 'Hostile';
  };

  // Start chat with NPC
  const handleStartChat = (npc: NPC) => {
    setSelectedNPC(npc);
    setChatMessages([]);
    setShowNPCModal(false);
    setShowChatModal(true);
  };

  // Send chat message
  const handleSendMessage = async () => {
    if (!chatInput.trim() || !selectedNPC || isSending) return;
    
    const userMessage = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsSending(true);
    
    try {
      const response = await api.post('/npc/chat', {
        npc_id: selectedNPC.npc_id,
        message: userMessage,
        chat_history: chatMessages.slice(-10) // Send last 10 messages for context
      });
      
      setChatMessages(prev => [...prev, { role: 'assistant', content: response.data.response }]);
      
      // Show toast if promotion point was awarded (every 3 messages)
      if (response.data.promotion_points_awarded && response.data.promotion_points_awarded > 0) {
        showToast(response.data.promotion_points_awarded, 'promotion', 'Discussion');
        // Reload career info to update HUD
        loadCareerInfo();
      }
      
      // Check if challenge was completed (NPC validated)
      if (response.data.challenge_completed && activeChallenge) {
        console.log('Challenge completed via keyword!');
        // Auto-complete the challenge
        try {
          const completeResponse = await api.post(`/challenges/${activeChallenge.challenge_id}/complete`);
          setChallengeStatus('completed');
          setActiveChallenge(null);
          setChallengeTimer(null);
          
          // Show promotion points toast for challenge completion
          if (completeResponse.data.promotion_points_gained) {
            showToast(completeResponse.data.promotion_points_gained, 'promotion', 'Points Carrière');
          }
          
          // Reload player data
          loadPlayer();
          loadCareerInfo();
          
          // Show success message
          setChatMessages(prev => [...prev, { 
            role: 'system', 
            content: `🎉 Défi réussi ! +${completeResponse.data.promotion_points_gained || 5} pts carrière` 
          }]);
        } catch (completeError) {
          console.error('Error completing challenge:', completeError);
        }
      }
      
      // Check if challenge failed (too many messages)
      if (response.data.challenge_failed && activeChallenge) {
        console.log('Challenge failed - too many messages!');
        setChallengeStatus('failed');
        setActiveChallenge(null);
        setChallengeTimer(null);
        
        // Show negative points toast for challenge failure
        showToast(-2, 'promotion', 'Points Carrière');
        
        // Reload player data
        loadPlayer();
        loadCareerInfo();
        
        // Show failure message
        setChatMessages(prev => [...prev, { 
          role: 'system', 
          content: "❌ Défi échoué ! -2 pts carrière" 
        }]);
      }
      
      // Check if this chat is part of a CHAT_WITH_NPC objective (Quest 3)
      if (activeQuestData?.quest_id === 'Q003_CONFLIT_EQUIPE') {
        const currentObj = activeQuestData.objectives?.[currentObjectiveIndex];
        if (currentObj?.type === 'CHAT_WITH_NPC' && currentObj.target_npc === selectedNPC.npc_id) {
          // Increment message count (count user messages only)
          const newCount = chatMessageCountRef.current + 1;
          chatMessageCountRef.current = newCount;
          setChatMessageCount(newCount);
          
          console.log(`CHAT_WITH_NPC: Message ${newCount}/${currentObj.min_messages} sent to ${selectedNPC.npc_id}`);
          
          // Check if objective is complete
          if (newCount >= (currentObj.min_messages || 3)) {
            console.log('CHAT_WITH_NPC: Objective complete! Advancing...');
            
            // Show completion message
            setChatMessages(prev => [...prev, { 
              role: 'system', 
              content: `✅ Objectif terminé ! Tu as bien discuté avec ${selectedNPC.name.split(' ')[0]}.` 
            }]);
            
            // Close chat and advance to next objective
            setTimeout(() => {
              setShowChatModal(false);
              setChatMessageCount(0);
              chatMessageCountRef.current = 0;
              setChatMessages([]);
              setSelectedNPC(null);
              setCurrentObjectiveIndex(prev => prev + 1);
              showToast(0, 'xp', 'Objectif validé!');
            }, 1500);
          }
        }
      }
      
      // Scroll to bottom
      setTimeout(() => {
        chatScrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error('Chat error:', error);
      setChatMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "Désolé, je ne peux pas répondre pour le moment. Réessaie plus tard." 
      }]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Map Background - Vertically Centered */}
      <Image
        source={require('../assets/images/office_map.png')}
        style={styles.mapImage}
        resizeMode="contain"
      />
      
      {/* Game HUD Header - Simplified with Career Progress */}
      <View style={styles.gameHud}>
        <View style={styles.hudRow}>
          {/* Player Info Section */}
          <TouchableOpacity style={styles.hudPlayerSection} onPress={() => router.push('/profile')}>
            {/* Avatar with Level Badge */}
            <View style={styles.hudAvatarContainer}>
              {player?.selected_avatar && PLAYER_AVATARS[player.selected_avatar] ? (
                <Image
                  source={PLAYER_AVATARS[player.selected_avatar]}
                  style={styles.hudAvatar}
                />
              ) : (
                <View style={styles.hudAvatarFallback}>
                  <Ionicons name="person" size={18} color={COLORS.white} />
                </View>
              )}
              <View style={styles.hudLevelBadge}>
                <Text style={styles.hudLevelText}>{player?.level || 1}</Text>
              </View>
            </View>
          </TouchableOpacity>
          
          {/* Career Progression - Takes most space */}
          <View style={styles.hudCareerSection}>
            <View style={styles.hudCareerHeader}>
              <Text style={styles.hudCareerTitle}>
                {careerInfo?.current_level?.title || 'Collaborateur'}
              </Text>
              {careerInfo?.next_level && (
                <Text style={styles.hudCareerNext}>
                  → {careerInfo.next_level.title}
                </Text>
              )}
            </View>
            <View style={styles.hudCareerBarBg}>
              <View 
                style={[
                  styles.hudCareerBarFill, 
                  { 
                    width: careerInfo?.promotion 
                      ? `${Math.min(100, ((careerInfo.promotion?.score || 0) / careerInfo.promotion.threshold) * 100)}%`
                      : '0%'
                  }
                ]} 
              />
            </View>
            <Text style={styles.hudCareerScore}>
              {careerInfo?.promotion 
                ? `${Math.round(careerInfo.promotion?.score || 0)} / ${careerInfo.promotion.threshold} pts`
                : `${player?.xp || 0} XP`
              }
            </Text>
          </View>

          {/* Key Skills Icons */}
          <TouchableOpacity 
            style={styles.hudKeySkills}
            onPress={() => setShowKeySkillsDropdown(!showKeySkillsDropdown)}
          >
            {(careerInfo?.current_level?.key_skills || ['communication', 'resilience', 'organisation']).map((skill: string, index: number) => (
              <View key={skill} style={styles.hudSkillIcon}>
                <Ionicons 
                  name={SKILL_ICONS[skill] as any || 'star'} 
                  size={14} 
                  color={COLORS.primary} 
                />
                <Text style={styles.hudSkillValue}>
                  {player?.stats?.[skill] || 5}
                </Text>
              </View>
            ))}
          </TouchableOpacity>
        </View>

        {/* Key Skills Dropdown */}
        {showKeySkillsDropdown && (
          <View style={styles.keySkillsDropdown}>
            <Text style={styles.dropdownTitle}>Compétences clés</Text>
            {(careerInfo?.current_level?.key_skills || ['communication', 'resilience', 'organisation']).map((skill: string) => (
              <View key={skill} style={styles.dropdownSkillRow}>
                <View style={styles.dropdownSkillHeader}>
                  <Ionicons 
                    name={SKILL_ICONS[skill] as any || 'star'} 
                    size={16} 
                    color={COLORS.primary} 
                  />
                  <Text style={styles.dropdownSkillName}>{SKILL_LABELS[skill] || skill}</Text>
                </View>
                <View style={styles.dropdownSkillBarBg}>
                  <View 
                    style={[
                      styles.dropdownSkillBarFill, 
                      { width: `${Math.min(100, player?.stats?.[skill] || 5)}%` }
                    ]} 
                  />
                </View>
                <Text style={styles.dropdownSkillValue}>{player?.stats?.[skill] || 5}/100</Text>
              </View>
            ))}
            <TouchableOpacity 
              style={styles.dropdownCloseBtn}
              onPress={() => setShowKeySkillsDropdown(false)}
            >
              <Text style={styles.dropdownCloseBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Editor Mode Toggle - On map, below header, left side */}
      <TouchableOpacity 
        style={[styles.editorToggleButton, editorMode && styles.editorButtonActive]} 
        onPress={() => setEditorMode(!editorMode)}
      >
        <Ionicons name="construct" size={18} color={editorMode ? COLORS.white : COLORS.dark} />
      </TouchableOpacity>

      {/* Editor Mode Banner */}
      {editorMode && (
        <View style={styles.editorBanner}>
          <Text style={styles.editorBannerText}>MODE ÉDITEUR - Glissez les NPCs</Text>
        </View>
      )}

      {/* NPCs - Draggable in editor mode */}
      {Object.entries(displayPositions).map(([npcId, pos]) => {
        const sprite = NPC_SPRITES[npcId];
        const isNear = nearbyNPC?.npc_id === npcId;
        
        if (editorMode) {
          // Draggable NPC in editor mode
          return (
            <View
              key={npcId}
              style={[
                styles.npcContainer,
                styles.npcEditorMode,
                {
                  left: pos.x * MAP_WIDTH - 22,
                  top: MAP_TOP + pos.y * MAP_HEIGHT - 22,
                },
              ]}
              {...createNpcPanResponder(npcId).panHandlers}
            >
              {sprite && (
                <Image
                  source={sprite}
                  style={styles.npcSprite}
                  resizeMode="contain"
                />
              )}
              <View style={styles.npcNumberBadge}>
                <Text style={styles.npcNumberText}>
                  {NPC_NAMES[npcId]?.split('.')[0] || '?'}
                </Text>
              </View>
            </View>
          );
        }
        
        // Normal NPC (not in editor mode)
        return (
          <TouchableOpacity
            key={npcId}
            style={[
              styles.npcContainer,
              {
                left: pos.x * MAP_WIDTH - 22,
                top: MAP_TOP + pos.y * MAP_HEIGHT - 22,
              },
              isNear && styles.npcHighlight,
            ]}
            onPress={() => {
              const npc = npcs.find(n => n.npc_id === npcId);
              if (npc) {
                setSelectedNpcForCard(npc);
              }
            }}
          >
            {sprite && (
              <Image
                source={sprite}
                style={styles.npcSprite}
                resizeMode="contain"
              />
            )}
          </TouchableOpacity>
        );
      })}

        {/* Draggable Player marker */}
        <View
          {...playerPanResponder.panHandlers}
          style={[
            styles.playerMarker,
            {
              left: playerPos.x * MAP_WIDTH - 22,
              top: MAP_TOP + playerPos.y * MAP_HEIGHT - 22,
            },
          ]}
        >
          {player?.selected_avatar && PLAYER_AVATARS[player.selected_avatar] ? (
            <Image
              source={PLAYER_AVATARS[player.selected_avatar]}
              style={styles.playerAvatarImage}
            />
          ) : (
            <View style={styles.playerInner}>
              <Ionicons name="person" size={20} color={COLORS.background} />
            </View>
          )}
          <View style={styles.playerRing} />
        </View>

        {/* Interactive Quest Marker (INTERACT_MARKER or GO_TO_MARKER) */}
        {activeQuestData && (() => {
          const objective = activeQuestData.objectives?.[currentObjectiveIndex];
          if (!objective?.marker) return null;
          
          const marker = objective.marker;
          const isGoToMarker = objective.type === 'GO_TO_MARKER';
          const isInteractMarker = objective.type === 'INTERACT_MARKER';
          
          if (isGoToMarker || isInteractMarker) {
            return (
              <TouchableOpacity
                style={[
                  styles.questMarkerContainer,
                  {
                    left: marker.x * MAP_WIDTH - 25,
                    top: MAP_TOP + marker.y * MAP_HEIGHT - 25,
                  },
                ]}
                onPress={() => {
                  if (isPlayerNearMarker(marker)) {
                    if (isInteractMarker) {
                      setShowMarkerBubble(true);
                    }
                    // GO_TO_MARKER auto-validates via validateCurrentObjective
                  } else {
                    Alert.alert('Trop loin', 'Rapproche-toi du marqueur.');
                  }
                }}
              >
                <Animated.View 
                  style={[
                    styles.questMarkerHalo,
                    { transform: [{ scale: markerPulseAnim }] }
                  ]}
                />
                <View style={styles.questMarkerIcon}>
                  <Ionicons 
                    name={marker.icon === 'cafe' ? "cafe" : (isGoToMarker ? "location" : "easel")} 
                    size={22} 
                    color={COLORS.dark} 
                  />
                </View>
              </TouchableOpacity>
            );
          }
          return null;
        })()}

        {/* Marker Interaction Bubble */}
        {showMarkerBubble && activeQuestData && (
          (() => {
            const objective = activeQuestData.objectives?.[currentObjectiveIndex];
            if (objective?.marker) {
              return (
                <View 
                  style={[
                    styles.markerBubble,
                    {
                      left: objective.marker.x * MAP_WIDTH - 75,
                      top: MAP_TOP + objective.marker.y * MAP_HEIGHT - 100,
                    },
                  ]}
                >
                  <Text style={styles.markerBubbleTitle}>{objective.marker.label}</Text>
                  <TouchableOpacity
                    style={styles.markerBubbleButton}
                    onPress={handleMarkerInteraction}
                  >
                    <Ionicons name="play" size={16} color={COLORS.dark} />
                    <Text style={styles.markerBubbleButtonText}>Lancer</Text>
                  </TouchableOpacity>
                </View>
              );
            }
            return null;
          })()
        )}

        {/* Dialogue Countdown Overlay */}
        {waitingForDialogue && (
          <View style={styles.countdownOverlay}>
            <View style={styles.countdownBox}>
              <Ionicons name={activeQuestData?.quest_id === 'Q003_CONFLIT_EQUIPE' ? "cafe" : "time"} size={32} color={COLORS.primary} />
              <Text style={styles.countdownText}>{dialogueCountdown}</Text>
              <Text style={styles.countdownLabel}>
                {activeQuestData?.quest_id === 'Q003_CONFLIT_EQUIPE' ? 'Pause café...' : 'Présentation en cours...'}
              </Text>
            </View>
          </View>
        )}

        {/* NPC interaction bubble - appears when player is near NPC */}
        {nearbyNPC && !editorMode && !hideNpcBubble && !selectedNpcForCard && (
          <View style={[
            styles.npcBubble,
            {
              left: (displayPositions[nearbyNPC.npc_id]?.x || 0.5) * MAP_WIDTH - 70,
              top: MAP_TOP + (displayPositions[nearbyNPC.npc_id]?.y || 0.5) * MAP_HEIGHT - 85,
            }
          ]}>
            <View style={styles.npcBubbleContent}>
              <TouchableOpacity 
                style={styles.npcBubbleClose}
                onPress={() => setHideNpcBubble(true)}
              >
                <Ionicons name="close" size={14} color="#999" />
              </TouchableOpacity>
              <Text style={styles.npcBubbleName}>{nearbyNPC.name.split(' ')[0]}</Text>
              
              {/* Challenge button - if NPC is challenge-related */}
              {isNpcChallengeRelated && activeChallenge && (
                <TouchableOpacity 
                  style={styles.npcBubbleButtonQuest}
                  onPress={() => handleStartChat(nearbyNPC)}
                >
                  <Ionicons 
                    name={activeChallenge.type === 'timer' ? 'timer' : 'trophy'} 
                    size={16} 
                    color={COLORS.dark} 
                  />
                  <Text style={styles.npcBubbleButtonTextDark}>Défi</Text>
                </TouchableOpacity>
              )}
              
              {/* Listen button for Quest 2 DIALOGUE_CHOICE objective with Sarah */}
              {!isNpcChallengeRelated && (() => {
                // Check if Quest 2 is active with DIALOGUE_CHOICE objective
                const isQuest2Active = activeQuestData?.quest_id === 'Q002_DEADLINE_IMPOSSIBLE';
                const currentObj = activeQuestData?.objectives?.[currentObjectiveIndex];
                const isDialogueObjective = currentObj?.type === 'DIALOGUE_CHOICE' && currentObj?.target_npc === nearbyNPC.npc_id;
                
                if (isQuest2Active && isDialogueObjective) {
                  return (
                    <TouchableOpacity 
                      style={styles.npcBubbleButtonQuest}
                      onPress={() => {
                        setHideNpcBubble(true);
                        // Navigate to quest dialogue with player position
                        router.push({
                          pathname: '/quest',
                          params: { 
                            questId: activeQuestData.quest_id,
                            startState: 'S1_INTRO',
                            fromInteractive: 'true',
                            playerPosX: String(playerPosRef.current.x),
                            playerPosY: String(playerPosRef.current.y)
                          }
                        });
                      }}
                    >
                      <Ionicons name="ear" size={16} color={COLORS.dark} />
                      <Text style={styles.npcBubbleButtonTextDark}>Écouter</Text>
                    </TouchableOpacity>
                  );
                }
                return null;
              })()}
              
              {/* Yellow chat button for Quest 3 CHAT_WITH_NPC objective with Emma */}
              {!isNpcChallengeRelated && (() => {
                const isQuest3Active = activeQuestData?.quest_id === 'Q003_CONFLIT_EQUIPE';
                const currentObj = activeQuestData?.objectives?.[currentObjectiveIndex];
                const isChatObjective = currentObj?.type === 'CHAT_WITH_NPC' && currentObj?.target_npc === nearbyNPC.npc_id;
                
                if (isQuest3Active && isChatObjective) {
                  const minMessages = currentObj.min_messages || 3;
                  const remaining = Math.max(0, minMessages - chatMessageCount);
                  return (
                    <TouchableOpacity 
                      style={styles.npcBubbleButtonQuest}
                      onPress={() => {
                        setHideNpcBubble(true);
                        handleStartChat(nearbyNPC);
                      }}
                    >
                      <Ionicons name="chatbubbles" size={16} color={COLORS.dark} />
                      <Text style={styles.npcBubbleButtonTextDark}>
                        {remaining > 0 ? `Discuter (${remaining})` : 'Discuter'}
                      </Text>
                    </TouchableOpacity>
                  );
                }
                return null;
              })()}
              
              {/* Yellow dialogue button for Quest 3 DIALOGUE_CHOICE with Lucas (auto_trigger) */}
              {!isNpcChallengeRelated && (() => {
                const isQuest3Active = activeQuestData?.quest_id === 'Q003_CONFLIT_EQUIPE';
                const currentObj = activeQuestData?.objectives?.[currentObjectiveIndex];
                const isDialogueObjective = currentObj?.type === 'DIALOGUE_CHOICE' && 
                                            currentObj?.target_npc === nearbyNPC.npc_id &&
                                            currentObj?.auto_trigger;
                
                if (isQuest3Active && isDialogueObjective) {
                  return (
                    <TouchableOpacity 
                      style={styles.npcBubbleButtonQuest}
                      onPress={() => {
                        setHideNpcBubble(true);
                        // Navigate to quest dialogue with player position
                        router.push({
                          pathname: '/quest',
                          params: { 
                            questId: activeQuestData.quest_id,
                            startState: 'S1_INTRO',
                            fromInteractive: 'true',
                            playerPosX: String(playerPosRef.current.x),
                            playerPosY: String(playerPosRef.current.y)
                          }
                        });
                      }}
                    >
                      <Ionicons name="ear" size={16} color={COLORS.dark} />
                      <Text style={styles.npcBubbleButtonTextDark}>Écouter</Text>
                    </TouchableOpacity>
                  );
                }
                return null;
              })()}
              
              {/* Regular chat button - disabled for specific NPCs during active quests */}
              {!isNpcChallengeRelated && (() => {
                // Check if Quest 2 has DIALOGUE_CHOICE active for this NPC
                const isQuest2Active = activeQuestData?.quest_id === 'Q002_DEADLINE_IMPOSSIBLE';
                const currentObj = activeQuestData?.objectives?.[currentObjectiveIndex];
                const isDialogueObjective = currentObj?.type === 'DIALOGUE_CHOICE' && currentObj?.target_npc === nearbyNPC.npc_id;
                
                // If this NPC has the "Écouter" button, don't show "Discuter"
                if (isQuest2Active && isDialogueObjective) {
                  return null;
                }
                
                // Check if Quest 3 has special buttons for this NPC
                const isQuest3Active = activeQuestData?.quest_id === 'Q003_CONFLIT_EQUIPE';
                const isQuest3ChatNpc = currentObj?.type === 'CHAT_WITH_NPC' && currentObj?.target_npc === nearbyNPC.npc_id;
                const isQuest3DialogueNpc = currentObj?.type === 'DIALOGUE_CHOICE' && currentObj?.target_npc === nearbyNPC.npc_id && currentObj?.auto_trigger;
                
                // If Quest 3 has a special button for this NPC, don't show regular "Discuter"
                if (isQuest3Active && (isQuest3ChatNpc || isQuest3DialogueNpc)) {
                  return null;
                }
                
                // Check if Quest 1 is active (in_progress)
                const quest1Progress = player?.quest_progress?.find((qp: any) => qp.quest_id === 'Q001_REUNION_TENDUE');
                const isQuest1Active = quest1Progress?.status === 'in_progress' || activeQuestData?.quest_id === 'Q001_REUNION_TENDUE';
                
                // NPCs to disable during Quest 1
                const disabledNpcsDuringQuest1 = ['NPC_CLARA_COMM', 'NPC_JULIEN_JUNIOR', 'NPC_MARC_SENIOR', 'NPC_SARAH_MANAGER', 'NPC_LEA_COMMERCIAL'];
                const isNpcDisabled = isQuest1Active && disabledNpcsDuringQuest1.includes(nearbyNPC.npc_id);
                
                if (isNpcDisabled) {
                  return (
                    <View style={[styles.npcBubbleButton, styles.npcBubbleButtonDisabled]}>
                      <Ionicons name="chatbubbles" size={16} color="#666" />
                      <Text style={[styles.npcBubbleButtonText, { color: '#666' }]}>En réunion</Text>
                    </View>
                  );
                }
                
                return (
                  <TouchableOpacity 
                    style={styles.npcBubbleButton}
                    onPress={() => handleStartChat(nearbyNPC)}
                  >
                    <Ionicons name="chatbubbles" size={16} color={COLORS.white} />
                    <Text style={styles.npcBubbleButtonText}>Discuter</Text>
                  </TouchableOpacity>
                );
              })()}
            </View>
            <View style={styles.npcBubbleTail} />
          </View>
        )}
        
        {/* NPC Card Modal - Bottom Sheet style (opens when clicking on NPC) */}
        {selectedNpcForCard && (
          <View style={styles.npcCardOverlay}>
            <TouchableOpacity 
              style={styles.npcCardBackdrop} 
              onPress={() => setSelectedNpcForCard(null)}
              activeOpacity={1}
            />
            <View style={styles.npcCardBottomSheet}>
              {/* Header with avatar, name, role and close button */}
              <View style={styles.npcCardHeader}>
                <View style={styles.npcCardHeaderLeft}>
                  {NPC_FACES[selectedNpcForCard.npc_id] ? (
                    <Image 
                      source={NPC_FACES[selectedNpcForCard.npc_id]} 
                      style={styles.npcCardAvatarSmall}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={[styles.npcCardAvatarFallbackSmall, { backgroundColor: selectedNpcForCard.avatar_color }]}>
                      <Text style={styles.npcCardAvatarInitial}>{selectedNpcForCard.name[0]}</Text>
                    </View>
                  )}
                  <View style={styles.npcCardHeaderInfo}>
                    <Text style={styles.npcCardName}>{selectedNpcForCard.name}</Text>
                    <Text style={styles.npcCardRole}>{selectedNpcForCard.role}</Text>
                    {/* Relation badge */}
                    <View style={styles.npcCardRelationBadge}>
                      <Text style={styles.npcCardRelationText}>Neutre</Text>
                    </View>
                  </View>
                </View>
                <TouchableOpacity 
                  style={styles.npcCardClose}
                  onPress={() => setSelectedNpcForCard(null)}
                >
                  <Ionicons name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>
              
              <View style={styles.npcCardDivider} />
              
              {/* Personality section */}
              <View style={styles.npcCardSection}>
                <Text style={styles.npcCardSectionTitle}>Personnalité</Text>
                <View style={styles.npcCardInfoRow}>
                  <Text style={styles.npcCardInfoLabel}>Dominantes:</Text>
                  <Text style={styles.npcCardInfoValue}>
                    {selectedNpcForCard.personality_tags?.slice(0, 2).join(', ') || 'Non défini'}
                  </Text>
                </View>
                <View style={styles.npcCardInfoRow}>
                  <Text style={styles.npcCardInfoLabel}>Fragilités:</Text>
                  <Text style={styles.npcCardInfoValue}>Non défini</Text>
                </View>
              </View>
              
              {/* Skills section */}
              <View style={styles.npcCardSection}>
                <Text style={styles.npcCardSectionTitle}>Compétences</Text>
                <Text style={styles.npcCardSkillsText}>
                  {selectedNpcForCard.dominant_skills?.join(', ') || 'Non défini'}
                </Text>
              </View>
              
              {/* Action button */}
              <TouchableOpacity 
                style={styles.npcCardActionButton}
                onPress={() => {
                  setSelectedNpcForCard(null);
                  handleStartChat(selectedNpcForCard);
                }}
              >
                <Ionicons name="chatbubbles" size={20} color={COLORS.white} />
                <Text style={styles.npcCardActionButtonText}>
                  Discuter avec {selectedNpcForCard.name.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Bottom hint area - Quest bubble, Challenge bubble, or default hint */}
        <View style={styles.bottomBubblesArea}>
          {/* Left side - Quest Icon (when collapsed) */}
          <View style={styles.bottomLeftIcon}>
            {currentQuestInfo && !showQuestBubble && (
              <TouchableOpacity 
                style={styles.bubbleIconButton}
                onPress={() => setShowQuestBubble(true)}
              >
                <Ionicons name="flag" size={20} color={COLORS.dark} />
              </TouchableOpacity>
            )}
          </View>

          {/* Right side - Challenge Icon (when collapsed) */}
          <View style={styles.bottomRightIcon}>
            {challengeStatus === 'active' && activeChallenge && !showChallengeBubble && (
              <TouchableOpacity 
                style={styles.bubbleIconButton}
                onPress={() => setShowChallengeBubble(true)}
              >
                <Ionicons 
                  name={activeChallenge.type === 'timer' ? 'timer' : 'trophy'} 
                  size={20} 
                  color={COLORS.dark} 
                />
                {activeChallenge.type === 'timer' && challengeTimer !== null && (
                  <View style={styles.miniTimerBadge}>
                    <Text style={styles.miniTimerText}>{challengeTimer}</Text>
                  </View>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Expanded Quest Bubble - Now shows interactive objectives */}
        {currentQuestInfo && showQuestBubble && (
          <View style={styles.expandedBubbleContainer}>
            <View style={styles.expandedBubble}>
              <TouchableOpacity 
                style={styles.bubbleCloseButton}
                onPress={() => setShowQuestBubble(false)}
              >
                <Ionicons name="close" size={16} color="#666" />
              </TouchableOpacity>
              <View style={styles.bubbleHeader}>
                <View style={styles.bubbleIconInline}>
                  <Ionicons name="flag" size={16} color={COLORS.dark} />
                </View>
                <Text style={styles.bubbleLabel}>QUÊTE</Text>
                {activeQuestData?.objectives && (
                  <View style={styles.objectiveProgressBadge}>
                    <Text style={styles.objectiveProgressText}>
                      {currentObjectiveIndex + 1}/{activeQuestData.objectives.length}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.bubbleTitle}>{currentQuestInfo.title}</Text>
              
              {/* Show only current objective if interactive quest is active */}
              {activeQuestData?.objectives ? (
                <View style={styles.objectivesListInBubble}>
                  {/* Only show the current objective */}
                  {activeQuestData.objectives[currentObjectiveIndex] && (
                    <View style={[styles.objectiveRowInBubble, styles.objectiveRowCurrent]}>
                      <View style={styles.objectiveNumberSmall}>
                        <Text style={styles.objectiveNumberSmallText}>{currentObjectiveIndex + 1}</Text>
                      </View>
                      <Text style={[styles.objectiveTextInBubble, styles.objectiveTextCurrent]}>
                        {activeQuestData.objectives[currentObjectiveIndex].text}
                      </Text>
                    </View>
                  )}
                </View>
              ) : (
                <>
                  {/* Before quest activation - just show the action button, no objective text */}
                  <TouchableOpacity
                    style={styles.bubbleActionButton}
                    onPress={() => {
                      setShowQuestBubble(false);
                      router.push('/quests');
                    }}
                  >
                    <Text style={styles.bubbleActionButtonText}>Voir les détails</Text>
                    <Ionicons name="arrow-forward" size={14} color={COLORS.dark} />
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
        )}

        {/* Expanded Challenge Bubble - Centered at bottom - CLICKABLE */}
        {challengeStatus === 'active' && activeChallenge && showChallengeBubble && (
          <TouchableOpacity 
            style={styles.expandedBubbleContainer}
            activeOpacity={0.9}
            onPress={() => {
              setShowChallengeBubble(false);
              router.push('/challenges');
            }}
          >
            <View style={styles.expandedBubble}>
              <TouchableOpacity 
                style={styles.bubbleCloseButton}
                onPress={(e) => {
                  e.stopPropagation();
                  setShowChallengeBubble(false);
                }}
              >
                <Ionicons name="close" size={16} color="#666" />
              </TouchableOpacity>
              <View style={styles.bubbleHeader}>
                <View style={styles.bubbleIconInline}>
                  <Ionicons 
                    name={activeChallenge.type === 'timer' ? 'timer' : 'trophy'} 
                    size={16} 
                    color={COLORS.dark} 
                  />
                </View>
                <Text style={styles.bubbleLabel}>DÉFI</Text>
                {activeChallenge.type === 'timer' && challengeTimer !== null && (
                  <View style={[
                    styles.timerInline,
                    challengeTimer <= 3 && styles.timerInlineUrgent
                  ]}>
                    <Text style={styles.timerInlineText}>{challengeTimer}s</Text>
                  </View>
                )}
              </View>
              <Text style={styles.bubbleTitle}>{activeChallenge.title}</Text>
              {nearbyNPC && nearbyNPC.npc_id === activeChallenge.target_npc_id ? (
                <Text style={[styles.bubbleInstruction, { color: COLORS.success }]}>
                  C'est lui ! Parle-lui !
                </Text>
              ) : activeChallenge.type === 'timer' ? (
                <Text style={styles.bubbleInstruction}>
                  Va voir {activeChallenge.target_name} !
                </Text>
              ) : (
                <Text style={styles.bubbleInstruction}>
                  Convaincs {activeChallenge.target_name}
                </Text>
              )}
              <Text style={styles.bubbleTapHint}>Appuie pour voir les détails →</Text>
            </View>
          </TouchableOpacity>
        )}

      {/* Welcome Back Modal */}
      <Modal
        visible={showWelcomeBack}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowWelcomeBack(false)}
      >
        <View style={styles.welcomeBackOverlay}>
          <View style={styles.welcomeBackCard}>
            <View style={styles.welcomeBackIconContainer}>
              <Ionicons name="gift" size={48} color={COLORS.primary} />
            </View>
            
            <Text style={styles.welcomeBackTitle}>Bon retour !</Text>
            <Text style={styles.welcomeBackSubtitle}>Vous nous avez manqué</Text>
            
            <View style={styles.welcomeBackGift}>
              <View style={styles.giftBadge}>
                <Ionicons name="sparkles" size={20} color="#FFD700" />
                <Text style={styles.giftText}>CADEAU</Text>
              </View>
              <View style={styles.giftDetail}>
                <Text style={styles.giftAmount}>+5</Text>
                <Text style={styles.giftLabel}>Résilience</Text>
              </View>
            </View>
            
            {welcomeBackData?.hours_away && (
              <Text style={styles.welcomeBackInfo}>
                Absent depuis {Math.round(welcomeBackData.hours_away)}h
              </Text>
            )}
            
            <TouchableOpacity
              style={styles.welcomeBackButton}
              onPress={() => {
                setShowWelcomeBack(false);
                showToast(5, 'stat', 'Résilience');
              }}
            >
              <Text style={styles.welcomeBackButtonText}>Merci !</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* NPC Info Modal */}
      <Modal
        visible={showNPCModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowNPCModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedNPC && (
              <>
                <View style={styles.modalHeader}>
                  <Image
                    source={NPC_SPRITES[selectedNPC.npc_id]}
                    style={styles.modalAvatar}
                    resizeMode="contain"
                  />
                  <View style={styles.modalTitleArea}>
                    <Text style={styles.modalName}>{selectedNPC.name}</Text>
                    <Text style={styles.modalRole}>{selectedNPC.role}</Text>
                    {(() => {
                      const rel = getRelationship(selectedNPC.npc_id);
                      return rel && (
                        <View style={styles.relationBadge}>
                          <Text style={styles.relationLabel}>
                            {getRelationLabel(rel.relationship_score)}
                          </Text>
                        </View>
                      );
                    })()}
                  </View>
                  <TouchableOpacity
                    style={styles.modalClose}
                    onPress={() => setShowNPCModal(false)}
                  >
                    <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalBody}>
                  <Text style={styles.modalSection}>Personnalité</Text>
                  <View style={styles.traitRow}>
                    <Text style={styles.traitLabel}>Dominantes:</Text>
                    <Text style={styles.traitValue}>{selectedNPC.personality?.dominantes?.join(', ') || 'Non défini'}</Text>
                  </View>
                  <View style={styles.traitRow}>
                    <Text style={styles.traitLabel}>Fragilités:</Text>
                    <Text style={styles.traitValue}>{selectedNPC.personality?.fragilites?.join(', ') || 'Non défini'}</Text>
                  </View>
                  
                  <Text style={styles.modalSection}>Compétences</Text>
                  <View style={styles.skillsGrid}>
                    {selectedNPC.skills && Object.entries(selectedNPC.skills).slice(0, 4).map(([skill, value]) => (
                      <View key={skill} style={styles.skillItem}>
                        <Text style={styles.skillName}>{skill}</Text>
                        <Text style={styles.skillValue}>{value as number}</Text>
                      </View>
                    ))}
                  </View>
                </ScrollView>

                <TouchableOpacity
                  style={styles.talkMainButton}
                  onPress={() => handleStartChat(selectedNPC)}
                >
                  <Ionicons name="chatbubbles" size={22} color={COLORS.background} />
                  <Text style={styles.talkMainButtonText}>Discuter avec {selectedNPC.name.split(' ')[0]}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Chat Modal */}
      <Modal
        visible={showChatModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowChatModal(false)}
      >
        <View style={styles.chatContainer}>
          {/* Chat Header - with safe area padding for iPhone */}
          <View style={styles.chatHeader}>
            <TouchableOpacity 
              style={styles.chatCloseButton} 
              onPress={() => setShowChatModal(false)}
            >
              <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
            </TouchableOpacity>
            {selectedNPC && (
              <View style={styles.chatHeaderInfo}>
                <Image
                  source={NPC_SPRITES[selectedNPC.npc_id]}
                  style={styles.chatHeaderAvatar}
                  resizeMode="contain"
                />
                <View>
                  <Text style={styles.chatHeaderName}>{selectedNPC.name}</Text>
                  <Text style={styles.chatHeaderRole}>{selectedNPC.role}</Text>
                </View>
              </View>
            )}
            <TouchableOpacity 
              style={styles.chatCloseButtonX} 
              onPress={() => setShowChatModal(false)}
            >
              <Ionicons name="close" size={28} color="#FF5252" />
            </TouchableOpacity>
          </View>

          {/* Chat Messages */}
          <ScrollView 
            ref={chatScrollRef}
            style={styles.chatMessages}
            contentContainerStyle={styles.chatMessagesContent}
          >
            {chatMessages.length === 0 && (
              <View style={styles.chatEmpty}>
                <Ionicons name="chatbubble-ellipses" size={48} color={COLORS.textSecondary} />
                <Text style={styles.chatEmptyText}>
                  Commence une conversation avec {selectedNPC?.name.split(' ')[0]}
                </Text>
              </View>
            )}
            
            {chatMessages.map((msg, index) => (
              <View
                key={index}
                style={[
                  styles.chatBubble,
                  msg.role === 'user' ? styles.chatBubbleUser : styles.chatBubbleNPC
                ]}
              >
                <Text style={[
                  styles.chatBubbleText,
                  msg.role === 'user' ? styles.chatBubbleTextUser : styles.chatBubbleTextNPC
                ]}>
                  {msg.content}
                </Text>
              </View>
            ))}
            
            {isSending && (
              <View style={styles.chatTyping}>
                <ActivityIndicator size="small" color={COLORS.primary} />
                <Text style={styles.chatTypingText}>{selectedNPC?.name.split(' ')[0]} écrit...</Text>
              </View>
            )}
          </ScrollView>

          {/* Chat Input - with safe area padding for iPhone home indicator */}
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.chatInputContainer}>
              <TextInput
                style={styles.chatInput}
                placeholder="Écris ton message..."
                placeholderTextColor={COLORS.textSecondary}
                value={chatInput}
                onChangeText={setChatInput}
                multiline
                maxLength={500}
              />
              <TouchableOpacity
                style={[styles.sendButton, !chatInput.trim() && styles.sendButtonDisabled]}
                onPress={handleSendMessage}
                disabled={!chatInput.trim() || isSending}
              >
                <Ionicons name="send" size={20} color={chatInput.trim() ? COLORS.background : COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Quest Result Modal - Using the same DebriefModal as quest.tsx */}
      <DebriefModal
        visible={showQuestResultModal}
        data={questResult}
        onClose={() => setShowQuestResultModal(false)}
      />

      {/* Coordinates Panel - Editor Mode */}
      {editorMode && showCoordinatesPanel && (
        <View style={styles.coordinatesPanel}>
          <View style={styles.coordinatesPanelHeader}>
            <Text style={styles.coordinatesPanelTitle}>Coordonnées NPCs</Text>
            <TouchableOpacity onPress={() => setShowCoordinatesPanel(false)}>
              <Ionicons name="close" size={24} color={COLORS.dark} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.coordinatesList}>
            {Object.entries(editablePositions).map(([npcId, pos]) => (
              <View key={npcId} style={styles.coordinateItem}>
                <Text style={styles.coordinateNpcName}>
                  {NPC_NAMES[npcId] || npcId}
                </Text>
                <Text style={styles.coordinateValues}>
                  x: {pos.x.toFixed(2)} | y: {pos.y.toFixed(2)}
                </Text>
              </View>
            ))}
          </ScrollView>
          <TouchableOpacity style={styles.copyButton} onPress={copyCoordinates}>
            <Ionicons name="copy" size={18} color={COLORS.white} />
            <Text style={styles.copyButtonText}>Copier les coordonnées</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Show coordinates panel button when hidden */}
      {editorMode && !showCoordinatesPanel && (
        <TouchableOpacity 
          style={styles.showCoordinatesButton}
          onPress={() => setShowCoordinatesPanel(true)}
        >
          <Ionicons name="list" size={20} color={COLORS.white} />
        </TouchableOpacity>
      )}

      {/* Points Toast Notification */}
      <PointsToast
        visible={showPointsToast}
        points={toastPoints}
        type={toastType}
        label={toastLabel}
        onHide={() => setShowPointsToast(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  mapImage: {
    position: 'absolute',
    top: MAP_TOP,
    left: 0,
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
  },
  // Game HUD - Simplified with Career Progress
  gameHud: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: 48,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
    backgroundColor: '#1a1a1a',
    zIndex: 1000,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
  },
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hudPlayerSection: {
    marginRight: SPACING.md,
  },
  hudAvatarContainer: {
    position: 'relative',
  },
  hudAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: COLORS.primary,
    resizeMode: 'contain',
    backgroundColor: '#333',
  },
  hudAvatarFallback: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#333',
    borderWidth: 2,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hudLevelBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: COLORS.primary,
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1a1a1a',
  },
  hudLevelText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 9,
    color: COLORS.dark,
  },
  hudCareerSection: {
    flex: 1,
  },
  hudCareerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  hudCareerTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 12,
    color: COLORS.white,
  },
  hudCareerNext: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 10,
    color: COLORS.primary,
  },
  hudCareerBarBg: {
    height: 6,
    backgroundColor: '#333',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 2,
  },
  hudCareerBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  hudCareerScore: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 10,
    color: '#888',
  },
  // Key Skills in HUD
  hudKeySkills: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: SPACING.sm,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  hudSkillIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 4,
  },
  hudSkillValue: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 10,
    color: COLORS.white,
    marginLeft: 2,
  },
  // Key Skills Dropdown
  keySkillsDropdown: {
    position: 'absolute',
    top: HEADER_HEIGHT - 5,
    right: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.md,
    width: 220,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 2000,
  },
  dropdownTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 12,
    color: COLORS.dark,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  dropdownSkillRow: {
    marginBottom: SPACING.sm,
  },
  dropdownSkillHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  dropdownSkillName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 11,
    color: COLORS.dark,
    marginLeft: 6,
  },
  dropdownSkillBarBg: {
    height: 6,
    backgroundColor: '#e0e0e0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  dropdownSkillBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  dropdownSkillValue: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
    textAlign: 'right',
  },
  dropdownCloseBtn: {
    marginTop: SPACING.sm,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    paddingVertical: 6,
  },
  dropdownCloseBtnText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 11,
    color: COLORS.dark,
    textAlign: 'center',
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: 50,
    paddingBottom: SPACING.sm,
    backgroundColor: COLORS.white,
    zIndex: 1000,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  topLeft: {
    flexDirection: 'row',
  },
  topButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topCenter: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: SPACING.md,
  },
  topTitle: {
    fontFamily: 'Montserrat_700Bold',
    color: '#FFD700',
    fontSize: 18,
  },
  topSubtitle: {
    color: '#AAAAAA',
    fontSize: 12,
  },
  topRight: {
    flexDirection: 'row',
    gap: 8,
  },
  npcContainer: {
    position: 'absolute',
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  npcSprite: {
    width: 40,
    height: 40,
  },
  npcHighlight: {
    borderRadius: 22,
    borderWidth: 3,
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(255, 215, 0, 0.3)',
  },
  playerMarker: {
    position: 'absolute',
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  playerAvatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COLORS.primary,
    resizeMode: 'contain',
  },
  playerInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.background,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  playerRing: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: COLORS.primary,
    opacity: 0.5,
  },
  // NPC interaction bubble (appears above NPC when player is near)
  npcBubble: {
    position: 'absolute',
    width: 140,
    alignItems: 'center',
    zIndex: 200,
  },
  npcBubbleContent: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.dark,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    position: 'relative',
  },
  npcBubbleClose: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  npcBubbleName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
    marginBottom: SPACING.xs,
  },
  npcBubbleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dark,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: 14,
  },
  npcBubbleButtonDisabled: {
    backgroundColor: '#333',
    opacity: 0.7,
  },
  npcBubbleButtonQuest: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: 14,
  },
  npcBubbleButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.xs,
    color: COLORS.white,
    marginLeft: 4,
  },
  npcBubbleButtonTextDark: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.xs,
    color: COLORS.dark,
    marginLeft: 4,
  },
  npcBubbleTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: COLORS.dark,
    marginTop: -1,
  },
  // NPC Card Modal (Bottom Sheet style)
  npcCardOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 600,
  },
  npcCardBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  npcCardBottomSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.lg,
    paddingBottom: 40,
  },
  npcCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  npcCardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  npcCardAvatarSmall: {
    width: 70,
    height: 90,
    borderRadius: 10,
    marginRight: SPACING.md,
  },
  npcCardAvatarFallbackSmall: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  npcCardAvatarInitial: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 24,
    color: COLORS.white,
  },
  npcCardHeaderInfo: {
    flex: 1,
  },
  npcCardName: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 18,
    color: COLORS.dark,
    marginBottom: 2,
  },
  npcCardRole: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  npcCardRelationBadge: {
    backgroundColor: '#e8e8e8',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  npcCardRelationText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 11,
    color: '#666',
  },
  npcCardClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  npcCardDivider: {
    height: 1,
    backgroundColor: '#e8e8e8',
    marginVertical: SPACING.md,
  },
  npcCardSection: {
    marginBottom: SPACING.md,
  },
  npcCardSectionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 14,
    color: COLORS.dark,
    marginBottom: SPACING.xs,
  },
  npcCardInfoRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  npcCardInfoLabel: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 13,
    color: COLORS.textSecondary,
    marginRight: 6,
  },
  npcCardInfoValue: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 13,
    color: COLORS.dark,
    flex: 1,
  },
  npcCardSkillsText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 13,
    color: COLORS.dark,
  },
  npcCardActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dark,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: SPACING.sm,
  },
  npcCardActionButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 15,
    color: COLORS.white,
    marginLeft: 8,
  },
  hintPanel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  hintText: {
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
    fontSize: FONTS.sizes.sm,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
    paddingBottom: SPACING.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalAvatar: {
    width: 64,
    height: 64,
  },
  modalTitleArea: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  modalName: {
    fontFamily: 'Montserrat_700Bold',
    color: COLORS.textPrimary,
    fontSize: FONTS.sizes.xl,
  },
  modalRole: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.md,
  },
  relationBadge: {
    backgroundColor: COLORS.primary + '30',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  relationLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    color: COLORS.primary,
    fontSize: FONTS.sizes.sm,
  },
  modalClose: {
    padding: SPACING.sm,
  },
  modalBody: {
    padding: SPACING.lg,
    maxHeight: 250,
  },
  modalSection: {
    color: COLORS.primary,
    fontSize: FONTS.sizes.md,
    fontWeight: 'bold',
    marginBottom: SPACING.sm,
    marginTop: SPACING.md,
  },
  traitRow: {
    flexDirection: 'row',
    marginBottom: SPACING.xs,
  },
  traitLabel: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
    width: 100,
  },
  traitValue: {
    color: COLORS.textPrimary,
    fontSize: FONTS.sizes.sm,
    flex: 1,
  },
  skillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  skillItem: {
    width: '50%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingRight: SPACING.lg,
    marginBottom: SPACING.xs,
  },
  skillName: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
    textTransform: 'capitalize',
  },
  skillValue: {
    color: COLORS.primary,
    fontSize: FONTS.sizes.sm,
    fontWeight: 'bold',
  },
  talkMainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dark,
    marginHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: 12,
  },
  talkMainButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: COLORS.white,
    fontSize: FONTS.sizes.md,
    marginLeft: SPACING.sm,
  },
  // Chat Modal styles
  chatContainer: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: 60, // Safe area for iPhone notch/status bar
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: COLORS.white,
  },
  chatCloseButton: {
    padding: SPACING.sm,
  },
  chatCloseButtonX: {
    padding: SPACING.sm,
    backgroundColor: 'rgba(255, 82, 82, 0.15)',
    borderRadius: 20,
  },
  chatHeaderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginLeft: SPACING.sm,
  },
  chatHeaderAvatar: {
    width: 40,
    height: 40,
    marginRight: SPACING.sm,
  },
  chatHeaderName: {
    fontFamily: 'Montserrat_600SemiBold',
    color: COLORS.textPrimary,
    fontSize: FONTS.sizes.md,
  },
  chatHeaderRole: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
  },
  chatMessages: {
    flex: 1,
  },
  chatMessagesContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  chatEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl * 2,
  },
  chatEmptyText: {
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    textAlign: 'center',
  },
  chatBubble: {
    maxWidth: '80%',
    padding: SPACING.md,
    borderRadius: 16,
    marginBottom: SPACING.sm,
  },
  chatBubbleUser: {
    backgroundColor: COLORS.dark,
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  chatBubbleNPC: {
    backgroundColor: COLORS.backgroundLight,
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  chatBubbleText: {
    fontSize: FONTS.sizes.md,
    lineHeight: 22,
  },
  chatBubbleTextUser: {
    color: COLORS.white,
  },
  chatBubbleTextNPC: {
    color: COLORS.textPrimary,
  },
  chatTyping: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  chatTypingText: {
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
    fontSize: FONTS.sizes.sm,
    fontStyle: 'italic',
  },
  chatInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: 34, // Safe area for iPhone home indicator
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    backgroundColor: COLORS.white,
  },
  chatInput: {
    flex: 1,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 20,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    color: COLORS.textPrimary,
    fontSize: FONTS.sizes.md,
    maxHeight: 100,
    marginRight: SPACING.sm,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.backgroundLight,
  },
  // Editor Mode Styles
  editorButtonActive: {
    backgroundColor: COLORS.primary,
  },
  editorToggleButton: {
    position: 'absolute',
    top: MAP_TOP + 10, // Just below header, on the map
    left: SPACING.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    zIndex: 100,
  },
  editorBanner: {
    position: 'absolute',
    top: 95,
    left: 0,
    right: 0,
    backgroundColor: '#FF9800',
    paddingVertical: 6,
    zIndex: 999,
  },
  editorBannerText: {
    color: COLORS.white,
    textAlign: 'center',
    fontFamily: 'Montserrat_700Bold',
    fontSize: 12,
  },
  npcEditorMode: {
    borderWidth: 2,
    borderColor: '#FF9800',
    borderRadius: 22,
  },
  npcNumberBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#FF9800',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  npcNumberText: {
    color: COLORS.white,
    fontSize: 10,
    fontFamily: 'Montserrat_700Bold',
  },
  coordinatesPanel: {
    position: 'absolute',
    bottom: 20,
    left: 10,
    right: 10,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.md,
    maxHeight: 300,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    zIndex: 2000,
  },
  coordinatesPanelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingBottom: SPACING.sm,
  },
  coordinatesPanelTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 16,
    color: COLORS.dark,
  },
  coordinatesList: {
    maxHeight: 180,
  },
  coordinateItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  coordinateNpcName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 12,
    color: COLORS.dark,
    flex: 1,
  },
  coordinateValues: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dark,
    borderRadius: 8,
    padding: SPACING.sm,
    marginTop: SPACING.sm,
  },
  copyButtonText: {
    color: COLORS.white,
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 12,
    marginLeft: SPACING.xs,
  },
  showCoordinatesButton: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF9800',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2000,
  },
  // Challenge in hint panel styles
  hintPanelChallenge: {
    backgroundColor: '#202020',
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
  challengeHintIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  challengeHintContent: {
    flex: 1,
  },
  challengeHintTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
  },
  challengeHintText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.xs,
    color: '#aaa',
    marginTop: 2,
  },
  timerBubble: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 16,
    marginLeft: SPACING.sm,
  },
  timerBubbleUrgent: {
    backgroundColor: COLORS.error,
  },
  timerBubbleText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.dark,
  },
  // Bottom bubbles area - icons only
  bottomBubblesArea: {
    position: 'absolute',
    bottom: 30,
    left: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  bottomLeftIcon: {
    // Quest icon container (left side)
  },
  bottomRightIcon: {
    // Challenge icon container (right side)
  },
  bubbleIconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary, // Yellow background
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  bubbleCloseButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  miniTimerBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: COLORS.error,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  miniTimerText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 11,
    color: COLORS.white,
  },
  // Expanded bubble (Quest or Challenge) - unified style
  expandedBubbleContainer: {
    position: 'absolute',
    bottom: 30,
    left: SPACING.md,
    right: SPACING.md,
  },
  expandedBubble: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: SPACING.md,
    paddingTop: SPACING.lg,
    borderWidth: 2,
    borderColor: COLORS.primary,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  bubbleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  bubbleIconInline: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  bubbleLabel: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    letterSpacing: 1,
  },
  bubbleTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.md,
    color: COLORS.white,
    marginTop: SPACING.xs,
  },
  bubbleInstruction: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: '#aaa',
    marginTop: 4,
  },
  bubbleTapHint: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    marginTop: SPACING.sm,
    textAlign: 'right',
  },
  timerInline: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 'auto',
  },
  timerInlineUrgent: {
    backgroundColor: COLORS.error,
  },
  timerInlineText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
  },
  // Legacy styles (kept for compatibility)
  hintPanel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  hintText: {
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
    fontSize: FONTS.sizes.sm,
  },
  hintPanelChallenge: {
    backgroundColor: '#202020',
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
  challengeHintIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  challengeHintContent: {
    flex: 1,
  },
  challengeHintTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
  },
  hintPanelQuest: {
    backgroundColor: '#3F51B5',
    borderColor: '#3F51B5',
    borderWidth: 2,
  },
  questHintIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  questHintTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
  },
  questHintText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.xs,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  // Welcome Back Modal styles
  welcomeBackOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeBackCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: SPACING.xl,
    alignItems: 'center',
    width: '85%',
    maxWidth: 320,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  welcomeBackIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  welcomeBackTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 24,
    color: COLORS.dark,
    marginBottom: SPACING.xs,
  },
  welcomeBackSubtitle: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  welcomeBackGift: {
    backgroundColor: '#f8f8f8',
    borderRadius: 16,
    padding: SPACING.md,
    alignItems: 'center',
    width: '100%',
    marginBottom: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
  },
  giftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: SPACING.sm,
  },
  giftText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 10,
    color: COLORS.dark,
    marginLeft: 4,
    letterSpacing: 1,
  },
  giftDetail: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  giftAmount: {
    fontFamily: 'Montserrat_800ExtraBold',
    fontSize: 36,
    color: COLORS.success,
    marginRight: 8,
  },
  giftLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: COLORS.dark,
  },
  welcomeBackInfo: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  welcomeBackButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 40,
    width: '100%',
  },
  welcomeBackButtonText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 16,
    color: COLORS.dark,
    textAlign: 'center',
  },
  // Interactive Quest Marker styles
  questMarkerContainer: {
    position: 'absolute',
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 90,
  },
  questMarkerHalo: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 215, 0, 0.3)',
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  questMarkerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFD700',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  // Marker Bubble styles
  markerBubble: {
    position: 'absolute',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.md,
    width: 150,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 200,
  },
  markerBubbleTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 14,
    color: COLORS.dark,
    marginBottom: SPACING.sm,
  },
  markerBubbleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
  },
  markerBubbleButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 12,
    color: COLORS.dark,
    marginLeft: 4,
  },
  // Countdown Overlay
  countdownOverlay: {
    position: 'absolute',
    top: MAP_TOP,
    left: 0,
    right: 0,
    height: MAP_HEIGHT,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 500,
  },
  countdownBox: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: SPACING.xl,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 15,
  },
  countdownText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 48,
    color: COLORS.primary,
    marginTop: SPACING.sm,
  },
  countdownLabel: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  // Objective Progress Badge
  objectiveProgressBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 'auto',
  },
  objectiveProgressText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 10,
    color: COLORS.dark,
  },
  // Current Objective Row in bubble
  currentObjectiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  objectiveNumberSmall: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.xs,
  },
  objectiveNumberSmallText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 10,
    color: COLORS.dark,
  },
  bubbleObjectiveText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
    flex: 1,
  },
  // Objectives list in bubble
  objectivesListInBubble: {
    marginTop: SPACING.sm,
  },
  objectiveRowInBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 4,
  },
  objectiveRowCurrent: {
    backgroundColor: '#FFF9E6',
  },
  objectiveTextInBubble: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
    flex: 1,
  },
  objectiveTextCompleted: {
    color: COLORS.success,
    textDecorationLine: 'line-through',
  },
  objectiveTextCurrent: {
    color: COLORS.dark,
    fontFamily: 'Montserrat_600SemiBold',
  },
  bubbleActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: SPACING.sm,
  },
  bubbleActionButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 12,
    color: COLORS.dark,
    marginRight: 4,
  },
  // Objective Tracker Overlay
  objectiveTrackerOverlay: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    zIndex: 300,
  },
});
