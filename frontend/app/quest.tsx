import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../src/store/gameStore';
import { TopDownAvatar } from '../src/components/TopDownAvatar';
import { DialogueBox } from '../src/components/DialogueBox';
import { DebriefModal } from '../src/components/DebriefModal';
import { StressMeter } from '../src/components/StressMeter';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';

// NPC Sprites mapping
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

export default function QuestScreen() {
  const router = useRouter();
  const { questId } = useLocalSearchParams<{ questId: string }>();
  const activeQuestId = questId || 'Q001_REUNION_TENDUE';
  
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
  
  // Auto-start if quest is already in progress
  useEffect(() => {
    if (isQuestInProgress && !questStarted) {
      setQuestStarted(true);
      setQuestState(questProgress?.current_state || 'S1_INTRO');
    }
  }, [isQuestInProgress, questStarted, questProgress]);

  const handleStartQuest = async () => {
    if (isQuestCompleted) {
      setErrorMessage('Cette quête est déjà terminée. Choisis une autre quête !');
      return;
    }
    
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await startQuest(activeQuestId);
      setQuestStarted(true);
      setQuestState('S1_INTRO');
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
    closeDebrief();
    router.replace('/quests');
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

          {/* Quest giver */}
          {questGiver && (
            <View style={styles.questGiverCard}>
              {NPC_SPRITES[questGiver.npc_id] ? (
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

          {/* Recommended stats */}
          <View style={styles.recommendedCard}>
            <Text style={styles.recommendedTitle}>Stats recommandées</Text>
            <View style={styles.recommendedStats}>
              {Object.entries(currentQuest.recommended_stats).map(([stat, value]) => (
                <View key={stat} style={styles.recommendedStat}>
                  <Text style={styles.recommendedStatName}>{stat}</Text>
                  <Text style={styles.recommendedStatValue}>{value}+</Text>
                </View>
              ))}
            </View>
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
                <Text style={styles.completedText}>Tu as déjà terminé cette quête. Choisis-en une autre depuis le menu Quêtes.</Text>
              </View>
            </View>
          )}

          {/* Start button - only show if not completed */}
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

          {/* Back to quests button for completed quests */}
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

  // Quest gameplay
  return (
    <SafeAreaView style={styles.container}>
      {/* HUD */}
      <View style={styles.hud}>
        <View style={styles.hudLeft}>
          <Text style={styles.hudQuestTitle} numberOfLines={1}>
            {currentQuest?.title}
          </Text>
        </View>
        {player && (
          <View style={styles.hudRight}>
            <StressMeter value={player.stress} compact />
          </View>
        )}
      </View>

      {/* Game area */}
      <View style={styles.gameArea}>
        {/* Scene visualization */}
        <View style={styles.sceneContainer}>
          {/* Meeting room visual */}
          <View style={styles.meetingRoom}>
            <View style={styles.meetingTable} />
            
            {/* NPCs in scene */}
            {currentQuestState?.participants?.map((participant, index) => {
              const npc = npcs.find(n => n.npc_id === participant.npc_id);
              if (!npc) return null;
              
              const positions = [
                { top: 20, left: '50%' },
                { top: 80, left: '20%' },
                { top: 80, right: '20%' },
              ];
              
              return (
                <View 
                  key={participant.npc_id} 
                  style={[
                    styles.npcPosition,
                    positions[index] || {},
                  ]}
                >
                  {NPC_SPRITES[participant.npc_id] ? (
                    <Image source={NPC_SPRITES[participant.npc_id]} style={styles.npcAvatarMedium} />
                  ) : (
                    <TopDownAvatar color={npc.avatar_color} size={48} />
                  )}
                  <Text style={styles.npcLabel}>{npc.name.split(' ')[0]}</Text>
                </View>
              );
            })}

            {/* Player */}
            <View style={styles.playerPosition}>
              <TopDownAvatar color={COLORS.primary} size={48} isPlayer />
              <Text style={styles.npcLabel}>Vous</Text>
            </View>
          </View>
        </View>

        {/* Dialogue/Choice area */}
        <View style={styles.dialogueArea}>
          {currentQuestState?.type === 'DIALOGUE_SCENE' && currentQuestState.dialogue && (
            <DialogueBox
              dialogue={currentQuestState.dialogue[questDialogueIndex]}
              npcs={npcs}
              playerName={player?.avatar_name || 'Joueur'}
              playerAvatar={player?.selected_avatar}
              onAdvance={handleAdvance}
            />
          )}

          {currentQuestState?.type === 'CHOICE' && currentQuestState.choices && (
            <DialogueBox
              choices={currentQuestState.choices}
              prompt={currentQuestState.prompt}
              npcs={npcs}
              playerName={player?.avatar_name || 'Joueur'}
              playerAvatar={player?.selected_avatar}
              playerStats={player?.stats}
              playerTalents={player?.talents}
              onSelectChoice={handleSelectChoice}
            />
          )}

          {currentQuestState?.type === 'RESOLUTION' && (
            <View style={styles.resolutionContainer}>
              <Ionicons name="checkmark-circle" size={60} color="#4CAF50" />
              <Text style={styles.resolutionTitle}>Réunion terminée</Text>
              <Text style={styles.resolutionText}>
                Tu as géré ta première réunion sous tension.
              </Text>
              <TouchableOpacity
                style={styles.finishButton}
                onPress={handleCompleteQuest}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.finishButtonText}>Voir le débriefing</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      {/* Loading overlay */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#4CAF50" />
        </View>
      )}

      {/* Debrief Modal */}
      <DebriefModal
        visible={showDebrief}
        data={debriefData}
        onClose={handleCloseDebrief}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#888',
    marginTop: 12,
  },
  introContent: {
    padding: 20,
  },
  backButton: {
    marginBottom: 20,
  },
  questHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  questBadge: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  questTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 24,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  questChapter: {
    fontSize: 14,
    color: '#FFD700',
    marginTop: 4,
  },
  questGiverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  npcAvatarLarge: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  npcAvatarMedium: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  questGiverInfo: {
    marginLeft: 16,
  },
  questGiverLabel: {
    fontSize: 12,
    color: '#888',
  },
  questGiverName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 18,
    color: '#FFFFFF',
  },
  questGiverRole: {
    fontSize: 13,
    color: '#4CAF50',
  },
  summaryCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  summaryTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
  },
  summaryText: {
    fontSize: 15,
    color: '#FFFFFF',
    lineHeight: 22,
  },
  objectivesCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  objectivesTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
  },
  objectiveItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  objectiveNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  objectiveNumberText: {
    color: '#4CAF50',
    fontWeight: 'bold',
    fontSize: 12,
  },
  objectiveText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
  },
  recommendedCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  recommendedTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#888',
    marginBottom: 12,
  },
  recommendedStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  recommendedStat: {
    backgroundColor: 'rgba(33, 150, 243, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  recommendedStatName: {
    color: '#2196F3',
    fontWeight: 'bold',
    fontSize: 12,
  },
  recommendedStatValue: {
    color: '#64B5F6',
    fontSize: 11,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    paddingVertical: 16,
  },
  startButtonText: {
    fontFamily: 'Montserrat_700Bold',
    color: '#FFFFFF',
    fontSize: 18,
    marginLeft: 10,
  },
  // Gameplay styles
  hud: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  hudLeft: {
    flex: 1,
  },
  hudQuestTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    color: '#FFD700',
    fontSize: 14,
  },
  hudRight: {
    marginLeft: 12,
  },
  gameArea: {
    flex: 1,
  },
  sceneContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  meetingRoom: {
    width: '100%',
    height: 200,
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    position: 'relative',
    borderWidth: 2,
    borderColor: '#333',
  },
  meetingTable: {
    position: 'absolute',
    top: '40%',
    left: '20%',
    right: '20%',
    height: 40,
    backgroundColor: '#3a2a1a',
    borderRadius: 8,
  },
  npcPosition: {
    position: 'absolute',
    alignItems: 'center',
  },
  npcLabel: {
    fontSize: 10,
    color: COLORS.textPrimary,
    marginTop: 4,
    textAlign: 'center',
  },
  playerPosition: {
    position: 'absolute',
    bottom: 20,
    left: '50%',
    marginLeft: -24,
    alignItems: 'center',
  },
  dialogueArea: {
    padding: 16,
    paddingBottom: 24,
  },
  resolutionContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  resolutionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginTop: 12,
  },
  resolutionText: {
    fontSize: 15,
    color: '#CCCCCC',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  finishButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  finishButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: '#FFFFFF',
    fontSize: 16,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(244, 67, 54, 0.15)',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  errorText: {
    color: COLORS.error,
    marginLeft: SPACING.sm,
    flex: 1,
    fontSize: FONTS.sizes.sm,
  },
  completedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  completedInfo: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  completedTitle: {
    color: COLORS.success,
    fontWeight: 'bold',
    fontSize: FONTS.sizes.md,
    marginBottom: 4,
  },
  completedText: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
    lineHeight: 18,
  },
  backToQuestsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 12,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderWidth: 2,
    borderColor: COLORS.primary,
    marginTop: SPACING.md,
  },
  backToQuestsText: {
    color: COLORS.primary,
    fontWeight: 'bold',
    fontSize: FONTS.sizes.md,
    marginLeft: SPACING.sm,
  },
});
