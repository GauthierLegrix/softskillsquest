import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
  Dimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../src/store/gameStore';
import { TopDownAvatar } from '../src/components/TopDownAvatar';
import { DebriefModal } from '../src/components/DebriefModal';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// NPC Sprites mapping (top-down view)
const NPC_SPRITES: { [key: string]: any } = {
  NPC_MARC_SENIOR: require('../assets/images/npcs/marc_senior.png'),
  NPC_SARAH_MANAGER: require('../assets/images/npcs/sarah_manager.png'),
  NPC_JULIEN_JUNIOR: require('../assets/images/npcs/julien_junior.png'),
  NPC_AMINA_RH: require('../assets/images/npcs/amina_rh.png'),
  NPC_THOMAS_CEO: require('../assets/images/npcs/thomas_ceo.png'),
  NPC_CLARA_COMM: require('../assets/images/npcs/clara_comm.png'),
  NPC_HUGO_IT: require('../assets/images/npcs/hugo_it.png'),
  NPC_LEA_COMMERCIAL: require('../assets/images/npcs/lea_commercial.png'),
  NPC_ANTOINE_FINANCE: require('../assets/images/npcs/antoine_finance.png'),
  NPC_SOFIA_CONSULTANT: require('../assets/images/npcs/sofia_consultant.png'),
  NPC_LUCAS_DISCRET: require('../assets/images/npcs/lucas_discret.png'),
  NPC_EMMA_BIENETRE: require('../assets/images/npcs/emma_bienetre.png'),
};

// NPC Face avatars mapping (front view)
const NPC_FACES: { [key: string]: any } = {
  NPC_MARC_SENIOR: require('../assets/images/npc_faces/Marc.png'),
  NPC_SARAH_MANAGER: require('../assets/images/npc_faces/Sarah.png'),
  NPC_JULIEN_JUNIOR: require('../assets/images/npc_faces/Julien.png'),
  NPC_AMINA_RH: require('../assets/images/npc_faces/Amina.png'),
  NPC_THOMAS_CEO: require('../assets/images/npc_faces/Thomas.png'),
  NPC_CLARA_COMM: require('../assets/images/npc_faces/Clara.png'),
  NPC_HUGO_IT: require('../assets/images/npc_faces/Hugo.png'),
  NPC_LEA_COMMERCIAL: require('../assets/images/npc_faces/Lea.png'),
  NPC_ANTOINE_FINANCE: require('../assets/images/npc_faces/Antoine.png'),
  NPC_SOFIA_CONSULTANT: require('../assets/images/npc_faces/Sofia.png'),
  NPC_LUCAS_DISCRET: require('../assets/images/npc_faces/Lucas.png'),
  NPC_EMMA_BIENETRE: require('../assets/images/npc_faces/Emma.png'),
};

// Message type for chat history
interface ChatMessage {
  id: string;
  speaker: string;
  speakerId: string;
  text: string;
  isPlayer: boolean;
}

export default function QuestScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ 
    questId: string; 
    startState?: string;
    fromInteractive?: string;
    playerPosX?: string;
    playerPosY?: string;
  }>();
  
  // Extract params - handle both string and array cases from Expo Router
  const questId = Array.isArray(params.questId) ? params.questId[0] : params.questId;
  const startState = Array.isArray(params.startState) ? params.startState[0] : params.startState;
  const fromInteractive = Array.isArray(params.fromInteractive) ? params.fromInteractive[0] : params.fromInteractive;
  const playerPosX = Array.isArray(params.playerPosX) ? params.playerPosX[0] : params.playerPosX;
  const playerPosY = Array.isArray(params.playerPosY) ? params.playerPosY[0] : params.playerPosY;
  
  // Check if we're in interactive mode - direct check, no state needed
  const isInteractiveMode = fromInteractive === 'true';
  
  console.log('=== QUEST SCREEN PARAMS ===');
  console.log('questId:', questId);
  console.log('startState:', startState);
  console.log('fromInteractive:', fromInteractive);
  console.log('playerPosX:', playerPosX, 'playerPosY:', playerPosY);
  console.log('isInteractiveMode:', isInteractiveMode);
  console.log('Raw params:', JSON.stringify(params));
  
  const activeQuestId = questId || 'Q001_REUNION_TENDUE';
  const scrollViewRef = useRef<ScrollView>(null);
  
  const {
    player,
    npcs,
    currentQuest,
    currentQuestState,
    questDialogueIndex,
    showDebrief,
    debriefData,
    loadQuest,
    startQuest,
    advanceDialogue,
    selectChoice,
    completeQuest,
    closeDebrief,
    setQuestState,
    loadPlayer,
  } = useGameStore();
  
  const [isLoading, setIsLoading] = useState(true);
  const [questStarted, setQuestStarted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  
  // Check if quest is already completed
  const questProgress = player?.quest_progress?.find(qp => qp.quest_id === activeQuestId);
  const isQuestCompleted = questProgress?.status === 'completed';
  const isQuestInProgress = questProgress?.status === 'in_progress';

  useEffect(() => {
    const init = async () => {
      try {
        await loadPlayer();
        await loadQuest(activeQuestId);
      } catch (error) {
        console.error('Error loading quest:', error);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, [activeQuestId]);

  // Auto-start if quest is already in progress or coming from interactive mode
  useEffect(() => {
    // Wait for quest to be loaded
    if (!currentQuest || isLoading) return;
    
    if (!questStarted && questProgress) {
      if (isQuestInProgress) {
        console.log('Restoring quest in progress, state:', questProgress?.current_state);
        setQuestStarted(true);
        
        // If coming from interactive mode, use the provided startState
        if (isInteractiveMode && startState) {
          console.log('Coming from interactive mode, forcing state:', startState);
          // Small delay to ensure quest is fully loaded
          setTimeout(() => {
            setQuestState(startState);
          }, 100);
        } else {
          // Restore the current state
          const savedState = questProgress?.current_state || 'S1_INTRO';
          setTimeout(() => {
            setQuestState(savedState);
          }, 100);
        }
      }
    }
  }, [isQuestInProgress, questStarted, questProgress, currentQuest, isLoading, isInteractiveMode, startState, setQuestState]);

  // Add dialogue to chat history when dialogue changes
  useEffect(() => {
    if (currentQuestState?.type === 'DIALOGUE_SCENE' && currentQuestState.dialogue) {
      const currentDialogue = currentQuestState.dialogue[questDialogueIndex];
      if (currentDialogue) {
        const speaker = currentDialogue.speaker === 'PLAYER' 
          ? player?.avatar_name || 'Vous'
          : npcs.find(n => n.npc_id === currentDialogue.speaker)?.name || 'NPC';
        
        const newMessage: ChatMessage = {
          id: `${Date.now()}-${questDialogueIndex}`,
          speaker,
          speakerId: currentDialogue.speaker,
          text: currentDialogue.text,
          isPlayer: currentDialogue.speaker === 'PLAYER',
        };
        
        setChatHistory(prev => {
          // Avoid duplicates
          if (prev.some(m => m.text === newMessage.text && m.speaker === newMessage.speaker)) {
            return prev;
          }
          return [...prev, newMessage];
        });
        
        // Scroll to bottom
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    }
  }, [questDialogueIndex, currentQuestState]);

  const handleStartQuest = async () => {
    if (isQuestCompleted) {
      setErrorMessage('Cette quête est déjà terminée. Choisis une autre quête !');
      return;
    }
    
    setIsLoading(true);
    setErrorMessage(null);
    setChatHistory([]);
    try {
      await startQuest(activeQuestId);
      setQuestStarted(true);
      
      // Find the first dialogue state (skip TRIGGER states)
      const stateMachine = currentQuest?.state_machine;
      if (stateMachine?.states) {
        const startState = stateMachine.states.find((s: any) => s.id === stateMachine.start_state);
        if (startState?.type === 'TRIGGER' && startState.transitions?.[0]?.to) {
          // If start state is TRIGGER, go to the next state
          setQuestState(startState.transitions[0].to);
        } else if (startState) {
          setQuestState(startState.id);
        } else {
          setQuestState('S1_INTRO');
        }
      } else {
        setQuestState('S1_INTRO');
      }
    } catch (error: any) {
      console.error('Error starting quest:', error);
      const detail = error.response?.data?.detail || 'Erreur lors du démarrage de la quête';
      setErrorMessage(detail);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdvance = () => {
    advanceDialogue();
  };

  const handleSelectChoice = async (choice: any) => {
    // Add player choice to chat history
    const choiceMessage: ChatMessage = {
      id: `choice-${Date.now()}`,
      speaker: player?.avatar_name || 'Vous',
      speakerId: 'PLAYER',
      text: choice.label || choice.text || 'Choix sélectionné',
      isPlayer: true,
    };
    setChatHistory(prev => [...prev, choiceMessage]);
    
    setIsLoading(true);
    try {
      await selectChoice(choice);
    } catch (error) {
      console.error('Error selecting choice:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteQuest = async () => {
    // If coming from interactive mode, don't complete the quest here
    // Just go back to the game screen for next objective
    console.log('handleCompleteQuest called, isInteractiveMode:', isInteractiveMode);
    if (isInteractiveMode) {
      console.log('Interactive mode detected - navigating back to game for next objective');
      console.log('Restoring player position:', playerPosX, playerPosY);
      router.replace({
        pathname: '/game',
        params: { 
          continueInteractiveQuest: 'true',
          questId: questId,
          advanceToNextObjective: 'true',
          restorePosX: playerPosX || '',
          restorePosY: playerPosY || ''
        }
      });
      return;
    }
    
    setIsLoading(true);
    try {
      await completeQuest();
    } catch (error) {
      console.error('Error completing quest:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseDebrief = () => {
    // If coming from interactive mode, go back to game for next objective
    console.log('handleCloseDebrief called, isInteractiveMode:', isInteractiveMode);
    if (isInteractiveMode) {
      console.log('Interactive mode detected - navigating back to game for next objective');
      console.log('Restoring player position:', playerPosX, playerPosY);
      router.replace({
        pathname: '/game',
        params: { 
          continueInteractiveQuest: 'true',
          questId: questId,
          advanceToNextObjective: 'true',
          restorePosX: playerPosX || '',
          restorePosY: playerPosY || ''
        }
      });
      return;
    }
    
    closeDebrief();
    router.replace('/quests');
  };

  // Get current speaker NPC for dialogue box
  const getCurrentSpeakerName = () => {
    if (currentQuestState?.type === 'DIALOGUE_SCENE' && currentQuestState.dialogue) {
      const currentDialogue = currentQuestState.dialogue[questDialogueIndex];
      if (currentDialogue && currentDialogue.speaker !== 'PLAYER') {
        const npc = npcs.find(n => n.npc_id === currentDialogue.speaker);
        return npc?.name || 'NPC';
      }
    }
    return 'NPC';
  };

  if (isLoading && !currentQuest) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Chargement de la quête...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Quest intro screen
  if (!questStarted && currentQuest) {
    const questGiver = npcs.find(n => n.npc_id === currentQuest.quest_giver_npc_id);
    
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.introContent}>
          {/* Back button */}
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
          </TouchableOpacity>

          {/* Quest header */}
          <View style={styles.questHeader}>
            <View style={styles.questBadge}>
              <Ionicons name="flag" size={32} color={COLORS.primary} />
            </View>
            <Text style={styles.questTitle}>{currentQuest.title}</Text>
            <Text style={styles.questChapter}>Chapitre {currentQuest.chapter}</Text>
          </View>

          {/* Quest giver with face avatar */}
          {questGiver && (
            <View style={styles.questGiverCard}>
              {NPC_FACES[questGiver.npc_id] ? (
                <Image source={NPC_FACES[questGiver.npc_id]} style={styles.npcFaceIntro} />
              ) : NPC_SPRITES[questGiver.npc_id] ? (
                <Image source={NPC_SPRITES[questGiver.npc_id]} style={styles.npcAvatarLarge} />
              ) : (
                <TopDownAvatar color={questGiver.avatar_color} size={56} />
              )}
              <View style={styles.questGiverInfo}>
                <Text style={styles.questGiverLabel}>Donnée par</Text>
                <Text style={styles.questGiverName}>{questGiver.name}</Text>
                <Text style={styles.questGiverRole}>{questGiver.role}</Text>
              </View>
            </View>
          )}

          {/* Summary */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Briefing</Text>
            <Text style={styles.summaryText}>{currentQuest.summary}</Text>
          </View>

          {/* Objectives */}
          <View style={styles.objectivesCard}>
            <Text style={styles.objectivesTitle}>Objectifs</Text>
            {currentQuest.objectives.map((obj, index) => (
              <View key={obj.id} style={styles.objectiveItem}>
                <View style={styles.objectiveNumber}>
                  <Text style={styles.objectiveNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.objectiveText}>{obj.text}</Text>
              </View>
            ))}
          </View>

          {/* Error message */}
          {errorMessage && (
            <View style={styles.errorCard}>
              <Ionicons name="alert-circle" size={20} color={COLORS.error} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          {/* Completed badge */}
          {isQuestCompleted && (
            <View style={styles.completedCard}>
              <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
              <View style={styles.completedInfo}>
                <Text style={styles.completedTitle}>Quête terminée</Text>
                <Text style={styles.completedText}>Tu as déjà terminé cette quête.</Text>
              </View>
            </View>
          )}

          {/* Start button */}
          {!isQuestCompleted && (
            <TouchableOpacity
              style={styles.startButton}
              onPress={handleStartQuest}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="play" size={24} color="#FFFFFF" />
                  <Text style={styles.startButtonText}>Commencer la quête</Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {isQuestCompleted && (
            <TouchableOpacity
              style={styles.backToQuestsButton}
              onPress={() => router.replace('/quests')}
            >
              <Ionicons name="list" size={24} color={COLORS.primary} />
              <Text style={styles.backToQuestsText}>Voir les autres quêtes</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Quest gameplay - Chat Style Interface
  return (
    <View style={styles.gameContainer}>
      {/* Header HUD */}
      <SafeAreaView edges={['top']} style={styles.hudContainer}>
        <View style={styles.hud}>
          <TouchableOpacity style={styles.hudBackBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.hudCenter}>
            <Text style={styles.hudQuestTitle} numberOfLines={1}>
              {currentQuest?.title}
            </Text>
          </View>
          <View style={styles.hudStress}>
            <Ionicons 
              name="pulse" 
              size={16} 
              color={(player?.stress || 0) > 70 ? '#FF4444' : (player?.stress || 0) > 40 ? '#FFAA00' : '#44BB44'} 
            />
            <Text style={styles.hudStressText}>{player?.stress || 0}</Text>
          </View>
        </View>
      </SafeAreaView>

      {/* Main Content - Chat takes all space except footer */}
      <View style={styles.mainContent}>
        {/* Chat History - Scrollable, fills available space */}
        <ScrollView 
          ref={scrollViewRef}
          style={styles.chatHistory}
          contentContainerStyle={styles.chatHistoryContent}
          showsVerticalScrollIndicator={false}
        >
          {chatHistory.map((message) => {
            const messageNpc = !message.isPlayer ? npcs.find(n => n.npc_id === message.speakerId) : null;
            return (
              <View 
                key={message.id} 
                style={[
                  styles.chatMessage,
                  message.isPlayer ? styles.chatMessagePlayer : styles.chatMessageNpc
                ]}
              >
                {!message.isPlayer && messageNpc && (
                  <View style={styles.chatMessageAvatar}>
                    {NPC_FACES[message.speakerId] ? (
                      <Image source={NPC_FACES[message.speakerId]} style={styles.chatAvatarSmall} />
                    ) : (
                      <View style={[styles.chatAvatarFallback, { backgroundColor: messageNpc.avatar_color }]}>
                        <Text style={styles.chatAvatarInitial}>{message.speaker[0]}</Text>
                      </View>
                    )}
                  </View>
                )}
                <View style={[
                  styles.chatBubble,
                  message.isPlayer ? styles.chatBubblePlayer : styles.chatBubbleNpc
                ]}>
                  {!message.isPlayer && (
                    <Text style={styles.chatSpeakerName}>{message.speaker}</Text>
                  )}
                  <Text style={[
                    styles.chatText,
                    message.isPlayer ? styles.chatTextPlayer : styles.chatTextNpc
                  ]}>{message.text}</Text>
                </View>
              </View>
            );
          })}
          
          {/* Show resolution in chat area if quest is at resolution state - but NOT in interactive mode */}
          {currentQuestState?.type === 'RESOLUTION' && !isInteractiveMode && (
            <View style={styles.resolutionInChat}>
              <Ionicons name="checkmark-circle" size={50} color={COLORS.success} />
              <Text style={styles.resolutionTitle}>Quête terminée</Text>
              <Text style={styles.resolutionText}>
                Tu as terminé cette quête avec succès.
              </Text>
            </View>
          )}
          
          {/* Show different message in interactive mode */}
          {currentQuestState?.type === 'RESOLUTION' && isInteractiveMode && (
            <View style={styles.resolutionInChat}>
              <Ionicons name="checkmark-circle-outline" size={50} color={COLORS.primary} />
              <Text style={styles.resolutionTitle}>Discussion terminée</Text>
              <Text style={styles.resolutionText}>
                Retourne dans la salle pour terminer la réunion.
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Footer - Fixed at bottom */}
        <View style={styles.footer}>
          {/* Current Dialogue Box */}
          {currentQuestState?.type === 'DIALOGUE_SCENE' && currentQuestState.dialogue && currentQuestState.dialogue[questDialogueIndex] && (
            <TouchableOpacity 
              style={styles.dialogueBox}
              onPress={handleAdvance}
              activeOpacity={0.9}
            >
              <View style={styles.dialogueHeader}>
                <Text style={styles.dialogueSpeaker}>
                  {currentQuestState.dialogue[questDialogueIndex]?.speaker === 'PLAYER'
                    ? player?.avatar_name || 'Vous'
                    : getCurrentSpeakerName()}
                </Text>
              </View>
              <Text style={styles.dialogueText}>
                {currentQuestState.dialogue[questDialogueIndex]?.text}
              </Text>
              <Text style={styles.dialogueContinue}>Toucher pour continuer</Text>
            </TouchableOpacity>
          )}

          {/* Choices - Fixed at bottom */}
          {currentQuestState?.type === 'CHOICE' && currentQuestState.choices && currentQuestState.choices.length > 0 && (
            <View style={styles.choicesContainer}>
              <Text style={styles.choicesPrompt}>{currentQuestState.prompt || 'Que fais-tu ?'}</Text>
              <ScrollView style={styles.choicesScroll} showsVerticalScrollIndicator={false}>
                {currentQuestState.choices.map((choice: any, index: number) => (
                  <TouchableOpacity
                    key={choice.id || index}
                    style={styles.choiceButton}
                    onPress={() => handleSelectChoice(choice)}
                    disabled={isLoading}
                  >
                    <Text style={styles.choiceText}>{choice.label || choice.text || `Option ${index + 1}`}</Text>
                    {choice.conditions && choice.conditions.length > 0 && (
                      <View style={styles.choiceRequirement}>
                        <Text style={styles.choiceRequirementText}>
                          {choice.conditions.map((c: any) => `${c.stat} ${c.value}+`).join(', ')}
                        </Text>
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Resolution Button - Fixed at bottom */}
          {currentQuestState?.type === 'RESOLUTION' && (
            <View style={styles.resolutionFooter}>
              <TouchableOpacity
                style={styles.finishButton}
                onPress={handleCompleteQuest}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color={COLORS.dark} />
                ) : (
                  <Text style={styles.finishButtonText}>
                    {isInteractiveMode 
                      ? 'Retourner dans la salle' 
                      : 'Voir le débriefing'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
          
          {/* Empty state when nothing to show */}
          {!currentQuestState && questStarted && (
            <View style={styles.emptyFooter}>
              <Text style={styles.emptyFooterText}>Chargement...</Text>
            </View>
          )}
        </View>
      </View>

      {/* Loading overlay */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      )}

      {/* Debrief Modal */}
      <DebriefModal
        visible={showDebrief}
        data={debriefData}
        onClose={handleCloseDebrief}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  gameContainer: {
    flex: 1,
    backgroundColor: '#1a1a2e',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: SPACING.md,
    color: COLORS.textSecondary,
  },
  
  // Intro styles
  introContent: {
    padding: SPACING.lg,
    paddingBottom: 40,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  questHeader: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  questBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(254, 235, 23, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  questTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 24,
    color: COLORS.dark,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  questChapter: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  questGiverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  npcFaceIntro: {
    width: 70,
    height: 90,
    borderRadius: 8,
  },
  npcAvatarLarge: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  questGiverInfo: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  questGiverLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  questGiverName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: COLORS.dark,
  },
  questGiverRole: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  summaryCard: {
    backgroundColor: '#202020',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  summaryTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 14,
    color: COLORS.primary,
    marginBottom: SPACING.sm,
  },
  summaryText: {
    fontSize: 14,
    color: COLORS.white,
    lineHeight: 22,
  },
  objectivesCard: {
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  objectivesTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 14,
    color: COLORS.dark,
    marginBottom: SPACING.sm,
  },
  objectiveItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  objectiveNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  objectiveNumberText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 12,
    color: COLORS.dark,
  },
  objectiveText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.dark,
    lineHeight: 22,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(216, 40, 135, 0.1)',
    borderRadius: 8,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  errorText: {
    flex: 1,
    marginLeft: SPACING.sm,
    color: COLORS.error,
    fontSize: 14,
  },
  completedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  completedInfo: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  completedTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: COLORS.success,
  },
  completedText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    marginTop: SPACING.md,
  },
  startButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: COLORS.dark,
    marginLeft: SPACING.sm,
  },
  backToQuestsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f0f0',
    paddingVertical: SPACING.md,
    borderRadius: 12,
    marginTop: SPACING.md,
  },
  backToQuestsText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: COLORS.dark,
    marginLeft: SPACING.sm,
  },
  
  // Game HUD styles
  hudContainer: {
    backgroundColor: '#1a1a2e',
  },
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  hudBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  hudCenter: {
    flex: 1,
    marginHorizontal: SPACING.md,
  },
  hudQuestTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: COLORS.white,
    textAlign: 'center',
  },
  hudStress: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  hudStressText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 14,
    color: COLORS.white,
    marginLeft: 4,
  },
  
  // Main content
  mainContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  
  // Chat history - takes all available space
  chatHistory: {
    flex: 1,
  },
  chatHistoryContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  chatMessage: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
  },
  chatMessagePlayer: {
    justifyContent: 'flex-end',
  },
  chatMessageNpc: {
    justifyContent: 'flex-start',
  },
  chatMessageAvatar: {
    marginRight: SPACING.xs,
  },
  chatAvatarSmall: {
    width: 32,
    height: 40,
    borderRadius: 4,
  },
  chatAvatarFallback: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatAvatarInitial: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 14,
    color: COLORS.white,
  },
  chatBubble: {
    maxWidth: '75%',
    borderRadius: 12,
    padding: SPACING.sm,
  },
  chatBubblePlayer: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  chatBubbleNpc: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderBottomLeftRadius: 4,
  },
  chatSpeakerName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 11,
    color: COLORS.primary,
    marginBottom: 2,
  },
  chatText: {
    fontSize: 13,
    lineHeight: 18,
  },
  chatTextPlayer: {
    color: COLORS.dark,
  },
  chatTextNpc: {
    color: COLORS.white,
  },
  
  // Resolution in chat
  resolutionInChat: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    marginTop: SPACING.lg,
  },
  
  // Footer - Fixed at bottom
  footer: {
    // Footer container - no flex, just wraps content
  },
  
  // Dialogue box - always at bottom
  dialogueBox: {
    backgroundColor: '#2d2d44',
    borderTopWidth: 3,
    borderTopColor: COLORS.primary,
    padding: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  dialogueHeader: {
    marginBottom: SPACING.xs,
  },
  dialogueSpeaker: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 16,
    color: COLORS.primary,
  },
  dialogueText: {
    fontSize: 15,
    color: COLORS.white,
    lineHeight: 24,
    marginBottom: SPACING.sm,
  },
  dialogueContinue: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  
  // Choices - fixed at bottom
  choicesContainer: {
    backgroundColor: '#2d2d44',
    borderTopWidth: 3,
    borderTopColor: COLORS.primary,
    padding: SPACING.md,
    maxHeight: SCREEN_HEIGHT * 0.45,
  },
  choicesScroll: {
    maxHeight: SCREEN_HEIGHT * 0.35,
  },
  choicesPrompt: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 14,
    color: COLORS.white,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  choiceButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  choiceText: {
    fontSize: 14,
    color: COLORS.white,
    textAlign: 'center',
  },
  choiceRequirement: {
    marginTop: SPACING.xs,
    alignItems: 'center',
  },
  choiceRequirementText: {
    fontSize: 11,
    color: COLORS.primary,
    fontStyle: 'italic',
  },
  
  // Resolution footer
  resolutionFooter: {
    backgroundColor: '#2d2d44',
    borderTopWidth: 3,
    borderTopColor: COLORS.primary,
    padding: SPACING.md,
    alignItems: 'center',
  },
  resolutionTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 24,
    color: COLORS.white,
    marginTop: SPACING.md,
  },
  resolutionText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  finishButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  finishButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: COLORS.dark,
  },
  
  // Empty footer state
  emptyFooter: {
    backgroundColor: '#2d2d44',
    borderTopWidth: 3,
    borderTopColor: COLORS.primary,
    padding: SPACING.xl,
    alignItems: 'center',
  },
  emptyFooterText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
  },
  
  // Loading overlay
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
