import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../src/store/gameStore';
import { TopDownAvatar } from '../src/components/TopDownAvatar';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';
import { Quest } from '../src/types/game';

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

export default function QuestsListScreen() {
  const router = useRouter();
  const { player, npcs, availableQuests, loadAvailableQuests, loadNPCs, loadPlayer } = useGameStore();
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [selectedQuestResult, setSelectedQuestResult] = useState<any>(null);
  const [selectedQuest, setSelectedQuest] = useState<Quest | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const loadData = async () => {
    try {
      await Promise.all([loadPlayer(), loadNPCs(), loadAvailableQuests()]);
    } catch (error) {
      console.error('Error loading quests:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getQuestStatus = (quest: Quest): 'completed' | 'in_progress' | 'available' | 'locked' => {
    const progress = player?.quest_progress?.find(qp => qp.quest_id === quest.quest_id);
    if (progress?.status === 'completed') return 'completed';
    if (progress?.status === 'in_progress') return 'in_progress';
    
    // Check requirements
    const requiredQuests = quest.availability?.requires_quests_completed || [];
    const completedQuests = player?.quest_progress?.filter(qp => qp.status === 'completed').map(qp => qp.quest_id) || [];
    const allRequirementsMet = requiredQuests.every(rq => completedQuests.includes(rq));
    
    if (!allRequirementsMet) return 'locked';
    return 'available';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return COLORS.success;
      case 'in_progress': return COLORS.warning;
      case 'available': return COLORS.primary;
      default: return COLORS.textSecondary;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed': return 'Terminée';
      case 'in_progress': return 'En cours';
      case 'available': return 'Disponible';
      default: return 'Verrouillée';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return 'checkmark-circle';
      case 'in_progress': return 'time';
      case 'available': return 'play-circle';
      default: return 'lock-closed';
    }
  };

  const handleQuestPress = (quest: Quest) => {
    const status = getQuestStatus(quest);
    if (status === 'locked') return;
    
    // If quest is completed, show the result modal
    if (status === 'completed') {
      const progress = player?.quest_progress?.find(qp => qp.quest_id === quest.quest_id);
      if (progress?.completion_result) {
        setSelectedQuest(quest);
        setSelectedQuestResult(progress.completion_result);
        setShowResultModal(true);
        return;
      }
    }
    
    // Show quest detail modal for available or in_progress quests
    setSelectedQuest(quest);
    setShowDetailModal(true);
  };
  
  // Function to actually start the quest
  const handleStartQuest = () => {
    if (!selectedQuest) return;
    
    setShowDetailModal(false);
    
    // Check if quest has interactive objectives (new system)
    const hasInteractiveObjectives = selectedQuest.objectives?.some(
      (obj: any) => ['GO_TO_ZONE', 'INTERACT_MARKER', 'DIALOGUE_CHOICE', 'LEAVE_ZONE'].includes(obj.type)
    );
    
    if (hasInteractiveObjectives) {
      // Navigate to game screen with quest data for interactive mode
      router.push({
        pathname: '/game',
        params: { 
          startInteractiveQuest: selectedQuest.quest_id,
          questData: JSON.stringify(selectedQuest)
        }
      });
    } else {
      // Use old chat-based quest system
      router.push({
        pathname: '/quest',
        params: { questId: selectedQuest.quest_id }
      });
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Chargement des quêtes...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Quêtes</Text>
          <Text style={styles.headerSubtitle}>Chapitre {player?.current_chapter || 1}</Text>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.questCount}>{availableQuests.length}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.primary} />
        }
      >
        {/* Progress summary */}
        <View style={styles.progressCard}>
          <View style={styles.progressStat}>
            <Text style={styles.progressValue}>
              {player?.quest_progress?.filter(qp => qp.status === 'completed').length || 0}
            </Text>
            <Text style={styles.progressLabel}>Terminées</Text>
          </View>
          <View style={styles.progressDivider} />
          <View style={styles.progressStat}>
            <Text style={styles.progressValue}>
              {player?.quest_progress?.filter(qp => qp.status === 'in_progress').length || 0}
            </Text>
            <Text style={styles.progressLabel}>En cours</Text>
          </View>
          <View style={styles.progressDivider} />
          <View style={styles.progressStat}>
            <Text style={styles.progressValue}>{availableQuests.length}</Text>
            <Text style={styles.progressLabel}>Total</Text>
          </View>
        </View>

        {/* Quests list */}
        <Text style={styles.sectionTitle}>Missions disponibles</Text>
        
        {availableQuests.map((quest, index) => {
          const status = getQuestStatus(quest);
          const questGiver = npcs.find(n => n.npc_id === quest.quest_giver_npc_id);
          const isLocked = status === 'locked';
          
          return (
            <TouchableOpacity
              key={quest.quest_id}
              style={[styles.questCard, isLocked && styles.questCardLocked]}
              onPress={() => handleQuestPress(quest)}
              disabled={isLocked}
            >
              {/* Quest number */}
              <View style={[styles.questNumber, { borderColor: getStatusColor(status) }]}>
                <Text style={[styles.questNumberText, { color: getStatusColor(status) }]}>
                  {index + 1}
                </Text>
              </View>

              {/* Quest info */}
              <View style={styles.questInfo}>
                <View style={styles.questHeader}>
                  <Text style={[styles.questTitle, isLocked && styles.questTitleLocked]}>
                    {quest.title}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(status) + '30' }]}>
                    <Ionicons name={getStatusIcon(status) as any} size={14} color={getStatusColor(status)} />
                    <Text style={[styles.statusText, { color: getStatusColor(status) }]}>
                      {getStatusLabel(status)}
                    </Text>
                  </View>
                </View>
                
                <Text style={[styles.questSummary, isLocked && styles.questSummaryLocked]}>
                  {quest.summary}
                </Text>

                {/* Quest giver */}
                {questGiver && (
                  <View style={styles.questGiver}>
                    {NPC_FACES[questGiver.npc_id] ? (
                      <Image source={NPC_FACES[questGiver.npc_id]} style={styles.questGiverAvatar} />
                    ) : (
                      <TopDownAvatar color={isLocked ? COLORS.textSecondary : questGiver.avatar_color} size={24} />
                    )}
                    <Text style={[styles.questGiverName, isLocked && styles.questGiverNameLocked]}>
                      {questGiver.name}
                    </Text>
                  </View>
                )}

                {/* Tags */}
                <View style={styles.tagsContainer}>
                  {quest.tags.slice(0, 3).map(tag => (
                    <View key={tag} style={[styles.tag, isLocked && styles.tagLocked]}>
                      <Text style={[styles.tagText, isLocked && styles.tagTextLocked]}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Arrow */}
              <Ionicons 
                name={isLocked ? 'lock-closed' : 'chevron-forward'} 
                size={20} 
                color={isLocked ? COLORS.textSecondary : COLORS.primary} 
              />
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Quest Result Modal */}
      <Modal
        visible={showResultModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowResultModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.resultModalContent}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedQuestResult && selectedQuest && (
                <>
                  {/* Header with Trophy */}
                  <View style={styles.resultHeader}>
                    <View style={styles.trophyIcon}>
                      <Ionicons name="trophy" size={50} color="#FFD700" />
                    </View>
                    <Text style={styles.resultTitle}>Quête Terminée !</Text>
                    <Text style={styles.resultQuestName}>{selectedQuest.title}</Text>
                  </View>

                  {/* XP Gained */}
                  <View style={styles.xpSection}>
                    <View style={styles.xpBadge}>
                      <Ionicons name="star" size={24} color={COLORS.primary} />
                      <Text style={styles.xpValue}>+{selectedQuestResult.xp_gained} XP</Text>
                    </View>
                    {selectedQuestResult.level_up && (
                      <View style={styles.levelUpBadge}>
                        <Ionicons name="arrow-up-circle" size={20} color={COLORS.green} />
                        <Text style={styles.levelUpText}>Niveau {selectedQuestResult.new_level} !</Text>
                      </View>
                    )}
                  </View>

                  {/* Badge Earned */}
                  {selectedQuestResult.badge_name && (
                    <View style={styles.badgeEarnedSection}>
                      <View style={styles.badgeEarnedIcon}>
                        <Ionicons name="ribbon" size={30} color="#FF9800" />
                      </View>
                      <Text style={styles.badgeEarnedName}>{selectedQuestResult.badge_name}</Text>
                    </View>
                  )}

                  {/* Skills Improved */}
                  {selectedQuestResult.skills_touched && selectedQuestResult.skills_touched.length > 0 && (
                    <View style={styles.skillsSection}>
                      <Text style={styles.sectionLabel}>Compétences développées</Text>
                      {selectedQuestResult.skills_touched.map((skill: any, index: number) => (
                        <View key={index} style={styles.skillRow}>
                          <View style={styles.skillInfo}>
                            <Ionicons name="trending-up" size={18} color={COLORS.green} />
                            <Text style={styles.skillName}>{skill.label}</Text>
                          </View>
                          <View style={styles.skillLevel}>
                            <Text style={styles.skillLevelText}>{skill.level_hint}</Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Feedback Message */}
                  {selectedQuestResult.debrief_message && (
                    <View style={styles.feedbackBox}>
                      <Ionicons name="chatbubble-ellipses" size={20} color={COLORS.info} />
                      <Text style={styles.feedbackText}>{selectedQuestResult.debrief_message}</Text>
                    </View>
                  )}

                  {/* Tips */}
                  {selectedQuestResult.debrief_tips && selectedQuestResult.debrief_tips.length > 0 && (
                    <View style={styles.tipsBox}>
                      <Ionicons name="bulb" size={20} color="#8B7355" />
                      <Text style={styles.tipsText}>{selectedQuestResult.debrief_tips[0]}</Text>
                    </View>
                  )}

                  {/* Items Received */}
                  {selectedQuestResult.items_received && selectedQuestResult.items_received.length > 0 && (
                    <View style={styles.itemsSection}>
                      <Text style={styles.sectionLabel}>Objets reçus</Text>
                      {selectedQuestResult.items_received.map((item: any, index: number) => (
                        <View key={index} style={styles.itemRow}>
                          <Ionicons name="document-text" size={20} color={COLORS.primary} />
                          <Text style={styles.itemName}>{item.name}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Badges Received */}
                  {selectedQuestResult.badges_received && selectedQuestResult.badges_received.length > 0 && (
                    <View style={styles.badgesSection}>
                      <Text style={styles.sectionLabel}>Badges obtenus</Text>
                      {selectedQuestResult.badges_received.map((badge: any, index: number) => (
                        <View key={index} style={styles.badgeRow}>
                          <Ionicons name="ribbon" size={20} color="#FF9800" />
                          <View style={styles.badgeInfo}>
                            <Text style={styles.badgeName}>{badge.name}</Text>
                            <Text style={styles.badgeDesc}>{badge.description}</Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </>
              )}
            </ScrollView>

            {/* Close Button */}
            <TouchableOpacity 
              style={styles.continueButton} 
              onPress={() => setShowResultModal(false)}
            >
              <Text style={styles.continueButtonText}>Continuer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Quest Detail Modal */}
      <Modal
        visible={showDetailModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowDetailModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailModalContent}>
            {selectedQuest && (
              <>
                {/* Close button */}
                <TouchableOpacity 
                  style={styles.detailCloseButton}
                  onPress={() => setShowDetailModal(false)}
                >
                  <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                </TouchableOpacity>

                <ScrollView showsVerticalScrollIndicator={false}>
                  {/* Quest Header */}
                  <View style={styles.detailHeader}>
                    <View style={styles.detailIconContainer}>
                      <Ionicons name="flag" size={32} color={COLORS.primary} />
                    </View>
                    <Text style={styles.detailTitle}>{selectedQuest.title}</Text>
                    
                    {/* Quest giver */}
                    {(() => {
                      const questGiver = npcs.find(n => n.npc_id === selectedQuest.giver_npc_id);
                      return questGiver ? (
                        <View style={styles.detailQuestGiver}>
                          <Text style={styles.detailQuestGiverLabel}>Donnée par</Text>
                          <Text style={styles.detailQuestGiverName}>{questGiver.name}</Text>
                        </View>
                      ) : null;
                    })()}
                  </View>

                  {/* Tags */}
                  <View style={styles.detailTags}>
                    {selectedQuest.tags.map(tag => (
                      <View key={tag} style={styles.detailTag}>
                        <Text style={styles.detailTagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>

                  {/* Briefing */}
                  <View style={styles.detailSection}>
                    <Text style={styles.detailSectionTitle}>Briefing</Text>
                    <Text style={styles.detailSummary}>{selectedQuest.summary}</Text>
                  </View>

                  {/* Rewards */}
                  <View style={styles.detailSection}>
                    <Text style={styles.detailSectionTitle}>Récompenses</Text>
                    <View style={styles.detailRewards}>
                      <View style={styles.detailRewardItem}>
                        <Ionicons name="star" size={20} color={COLORS.primary} />
                        <Text style={styles.detailRewardText}>{selectedQuest.xp_reward} XP</Text>
                      </View>
                    </View>
                  </View>
                </ScrollView>

                {/* Start Quest Button */}
                <TouchableOpacity 
                  style={styles.startQuestButton}
                  onPress={handleStartQuest}
                >
                  <Text style={styles.startQuestButtonText}>Commencer la quête</Text>
                  <Ionicons name="arrow-forward" size={20} color="#000" />
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: SPACING.xs,
  },
  headerCenter: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  headerTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xl,
    color: COLORS.dark,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  headerRight: {
    backgroundColor: COLORS.dark,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 20,
  },
  questCount: {
    color: COLORS.white,
    fontWeight: 'bold',
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  progressCard: {
    flexDirection: 'row',
    backgroundColor: '#202020',
    borderRadius: 12,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  progressStat: {
    flex: 1,
    alignItems: 'center',
  },
  progressValue: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xxl,
    color: COLORS.primary,
  },
  progressLabel: {
    fontSize: FONTS.sizes.sm,
    color: '#b0b0b0',
    marginTop: 4,
  },
  progressDivider: {
    width: 1,
    backgroundColor: '#404040',
    marginHorizontal: SPACING.md,
  },
  sectionTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.dark,
    marginBottom: SPACING.md,
  },
  questCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#202020',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  questCardLocked: {
    opacity: 0.6,
  },
  questNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  questNumberText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
  },
  questInfo: {
    flex: 1,
  },
  questHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  questTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.white,
    flex: 1,
  },
  questTitleLocked: {
    color: '#808080',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: SPACING.sm,
  },
  statusText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.xs,
    marginLeft: 4,
  },
  questSummary: {
    fontSize: FONTS.sizes.sm,
    color: '#b0b0b0',
    marginBottom: SPACING.sm,
    lineHeight: 18,
  },
  questSummaryLocked: {
    color: '#606060',
  },
  questGiver: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  questGiverAvatar: {
    width: 28,
    height: 36,
    borderRadius: 4,
  },
  questGiverName: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    marginLeft: SPACING.xs,
  },
  questGiverNameLocked: {
    color: '#606060',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  tag: {
    backgroundColor: '#404040',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagLocked: {
    backgroundColor: '#303030',
  },
  tagText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
  },
  tagTextLocked: {
    color: '#606060',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  resultModalContent: {
    backgroundColor: '#202020',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
    maxHeight: '90%',
  },
  resultHeader: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: '#404040',
  },
  trophyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  resultTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 24,
    color: COLORS.primary,
  },
  resultQuestName: {
    fontSize: FONTS.sizes.md,
    color: '#b0b0b0',
    marginTop: SPACING.xs,
  },
  xpSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    gap: SPACING.md,
  },
  xpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(254, 235, 23, 0.15)',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
  },
  xpValue: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xl,
    color: COLORS.primary,
    marginLeft: SPACING.sm,
  },
  levelUpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(38, 169, 79, 0.15)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
  },
  levelUpText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.green,
    marginLeft: SPACING.xs,
  },
  badgeEarnedSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 152, 0, 0.15)',
    padding: SPACING.md,
    borderRadius: 12,
    marginBottom: SPACING.lg,
  },
  badgeEarnedIcon: {
    marginRight: SPACING.sm,
  },
  badgeEarnedName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: '#FF9800',
  },
  skillsSection: {
    marginBottom: SPACING.lg,
  },
  sectionLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    marginBottom: SPACING.sm,
    textTransform: 'uppercase',
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#2a2a2a',
    padding: SPACING.sm,
    borderRadius: 8,
    marginBottom: SPACING.xs,
  },
  skillInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  skillName: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
    marginLeft: SPACING.sm,
  },
  skillLevel: {
    backgroundColor: 'rgba(38, 169, 79, 0.2)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  skillLevelText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.green,
    fontWeight: 'bold',
  },
  feedbackBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(16, 139, 204, 0.15)',
    padding: SPACING.md,
    borderRadius: 12,
    marginBottom: SPACING.md,
  },
  feedbackText: {
    fontSize: FONTS.sizes.sm,
    color: '#a0c4d4',
    marginLeft: SPACING.sm,
    flex: 1,
    lineHeight: 20,
  },
  tipsBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(139, 115, 85, 0.2)',
    padding: SPACING.md,
    borderRadius: 12,
    marginBottom: SPACING.lg,
  },
  tipsText: {
    fontSize: FONTS.sizes.sm,
    color: '#c4b097',
    marginLeft: SPACING.sm,
    flex: 1,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  itemsSection: {
    marginBottom: SPACING.lg,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    padding: SPACING.sm,
    borderRadius: 8,
    marginBottom: SPACING.xs,
  },
  itemName: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
    marginLeft: SPACING.sm,
  },
  badgesSection: {
    marginBottom: SPACING.lg,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    padding: SPACING.sm,
    borderRadius: 8,
    marginBottom: SPACING.xs,
  },
  badgeInfo: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  badgeName: {
    fontSize: FONTS.sizes.sm,
    color: '#FF9800',
    fontWeight: 'bold',
  },
  badgeDesc: {
    fontSize: FONTS.sizes.xs,
    color: '#a0a0a0',
  },
  continueButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  continueButtonText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
  },
  // Detail Modal styles
  detailModalContent: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.lg,
    maxHeight: '85%',
  },
  detailCloseButton: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    zIndex: 10,
    padding: 4,
  },
  detailHeader: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
    paddingTop: SPACING.md,
  },
  detailIconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  detailTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xl,
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  detailQuestGiver: {
    alignItems: 'center',
  },
  detailQuestGiverLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
  },
  detailQuestGiverName: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  detailTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: SPACING.lg,
  },
  detailTag: {
    backgroundColor: '#2a2a2a',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  detailTagText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
  },
  detailSection: {
    marginBottom: SPACING.lg,
  },
  detailSectionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.white,
    marginBottom: SPACING.sm,
  },
  detailSummary: {
    fontSize: FONTS.sizes.sm,
    color: '#b0b0b0',
    lineHeight: 22,
  },
  detailRewards: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailRewardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  detailRewardText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  startQuestButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: 12,
    marginTop: SPACING.md,
    gap: 8,
  },
  startQuestButtonText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
  },
});
