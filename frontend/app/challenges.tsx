import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../src/services/api';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';

interface Challenge {
  challenge_id: string;
  title: string;
  description: string;
  type: string;
  status: string;
  requirements: any;
  rewards: {
    xp: number;
    stats: Record<string, number>;
  };
  penalties: {
    stats: Record<string, number>;
  };
  progress?: any;
}

export default function ChallengesScreen() {
  const router = useRouter();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadChallenges();
  }, []);

  const loadChallenges = async () => {
    try {
      const response = await api.get('/challenges');
      setChallenges(response.data);
    } catch (error) {
      console.error('Error loading challenges:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />;
      case 'failed':
        return <Ionicons name="close-circle" size={24} color={COLORS.error} />;
      case 'in_progress':
        return <Ionicons name="play-circle" size={24} color={COLORS.primary} />;
      case 'available':
        return <Ionicons name="flash" size={24} color="#FF9800" />;
      default:
        return <Ionicons name="lock-closed" size={24} color="#999" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Réussi';
      case 'failed':
        return 'Échoué';
      case 'in_progress':
        return 'En cours';
      case 'available':
        return 'Disponible';
      default:
        return 'Verrouillé';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return COLORS.success;
      case 'failed':
        return COLORS.error;
      case 'in_progress':
        return COLORS.primary;
      case 'available':
        return '#FF9800';
      default:
        return '#999';
    }
  };

  const formatStats = (stats: Record<string, number>) => {
    return Object.entries(stats)
      .map(([key, value]) => `${key.charAt(0).toUpperCase() + key.slice(1)} ${value > 0 ? '+' : ''}${value}`)
      .join(', ');
  };

  const handleChallengePress = (challenge: Challenge) => {
    setSelectedChallenge(challenge);
    setShowModal(true);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Chargement des défis...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.dark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Défis</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Intro */}
        <View style={styles.introCard}>
          <Ionicons name="trophy" size={32} color={COLORS.primary} />
          <Text style={styles.introText}>
            Complète des défis pour gagner des XP et améliorer tes compétences !
          </Text>
        </View>

        {/* Challenges List */}
        {challenges.map((challenge) => (
          <TouchableOpacity
            key={challenge.challenge_id}
            style={[
              styles.challengeCard,
              challenge.status === 'locked' && styles.challengeCardLocked,
            ]}
            onPress={() => handleChallengePress(challenge)}
            disabled={challenge.status === 'locked'}
          >
            <View style={styles.challengeHeader}>
              {getStatusIcon(challenge.status)}
              <View style={styles.challengeInfo}>
                <Text style={[
                  styles.challengeTitle,
                  challenge.status === 'locked' && styles.challengeTitleLocked
                ]}>
                  {challenge.title}
                </Text>
                <Text style={[
                  styles.challengeStatus,
                  { color: getStatusColor(challenge.status) }
                ]}>
                  {getStatusLabel(challenge.status)}
                </Text>
              </View>
              <View style={styles.xpBadge}>
                <Text style={styles.xpText}>+{challenge.rewards.xp} XP</Text>
              </View>
            </View>
            
            <Text style={[
              styles.challengeDescription,
              challenge.status === 'locked' && styles.challengeDescriptionLocked
            ]} numberOfLines={2}>
              {challenge.status === 'locked' 
                ? 'Termine la quête précédente pour débloquer ce défi'
                : challenge.description
              }
            </Text>

            {challenge.status !== 'locked' && (
              <View style={styles.challengeRewards}>
                <Text style={styles.rewardsLabel}>Récompenses :</Text>
                <Text style={styles.rewardsText}>
                  {formatStats(challenge.rewards.stats)}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Challenge Detail Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedChallenge && (
              <>
                <View style={styles.modalHeader}>
                  {getStatusIcon(selectedChallenge.status)}
                  <Text style={styles.modalTitle}>{selectedChallenge.title}</Text>
                  <TouchableOpacity onPress={() => setShowModal(false)}>
                    <Ionicons name="close" size={24} color={COLORS.dark} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalBody}>
                  {/* Status */}
                  <View style={[
                    styles.statusBanner,
                    { backgroundColor: getStatusColor(selectedChallenge.status) + '20' }
                  ]}>
                    <Text style={[
                      styles.statusBannerText,
                      { color: getStatusColor(selectedChallenge.status) }
                    ]}>
                      {getStatusLabel(selectedChallenge.status)}
                    </Text>
                  </View>

                  {/* Description */}
                  <Text style={styles.modalDescription}>
                    {selectedChallenge.description}
                  </Text>

                  {/* Type indicator */}
                  <View style={styles.typeIndicator}>
                    <Ionicons 
                      name={selectedChallenge.type === 'timer' ? 'timer' : 'chatbubbles'} 
                      size={20} 
                      color={COLORS.primary} 
                    />
                    <Text style={styles.typeText}>
                      {selectedChallenge.type === 'timer' 
                        ? `Temps limité : ${selectedChallenge.requirements?.time_limit_seconds}s`
                        : `Conversation : min ${selectedChallenge.requirements?.min_messages} messages`
                      }
                    </Text>
                  </View>

                  {/* Rewards */}
                  <View style={styles.rewardsSection}>
                    <Text style={styles.sectionTitle}>Récompenses en cas de réussite</Text>
                    <View style={styles.rewardsList}>
                      <View style={styles.rewardItem}>
                        <Ionicons name="star" size={18} color={COLORS.primary} />
                        <Text style={styles.rewardText}>+{selectedChallenge.rewards.xp} XP</Text>
                      </View>
                      {Object.entries(selectedChallenge.rewards.stats).map(([stat, value]) => (
                        <View key={stat} style={styles.rewardItem}>
                          <Ionicons name="trending-up" size={18} color={COLORS.success} />
                          <Text style={styles.rewardText}>
                            +{value} {stat.charAt(0).toUpperCase() + stat.slice(1)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Penalties */}
                  <View style={styles.penaltiesSection}>
                    <Text style={styles.sectionTitle}>Pénalités en cas d'échec</Text>
                    <View style={styles.rewardsList}>
                      {Object.entries(selectedChallenge.penalties.stats).map(([stat, value]) => (
                        <View key={stat} style={styles.rewardItem}>
                          <Ionicons name="trending-down" size={18} color={COLORS.error} />
                          <Text style={[styles.rewardText, { color: COLORS.error }]}>
                            {value} {stat.charAt(0).toUpperCase() + stat.slice(1)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </ScrollView>

                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setShowModal(false)}
                >
                  <Text style={styles.closeButtonText}>Fermer</Text>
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
    marginTop: SPACING.md,
    fontFamily: 'Montserrat_400Regular',
    color: COLORS.textSecondary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.dark,
  },
  content: {
    padding: SPACING.md,
  },
  introCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#202020',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  introText: {
    flex: 1,
    marginLeft: SPACING.md,
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.md,
    color: COLORS.white,
  },
  challengeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  challengeCardLocked: {
    opacity: 0.6,
    backgroundColor: '#f5f5f5',
  },
  challengeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  challengeInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  challengeTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
  },
  challengeTitleLocked: {
    color: '#999',
  },
  challengeStatus: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.xs,
    marginTop: 2,
  },
  xpBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: 12,
  },
  xpText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xs,
    color: COLORS.dark,
  },
  challengeDescription: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  challengeDescriptionLocked: {
    fontStyle: 'italic',
  },
  challengeRewards: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9f0',
    borderRadius: 8,
    padding: SPACING.sm,
  },
  rewardsLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.xs,
    color: COLORS.success,
    marginRight: SPACING.xs,
  },
  rewardsText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.xs,
    color: COLORS.success,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    width: '90%',
    maxHeight: '80%',
    padding: SPACING.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    flex: 1,
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.dark,
    marginLeft: SPACING.sm,
  },
  modalBody: {
    maxHeight: 400,
  },
  statusBanner: {
    borderRadius: 8,
    padding: SPACING.sm,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  statusBannerText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.md,
  },
  modalDescription: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.md,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
    lineHeight: 22,
  },
  typeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: SPACING.sm,
    marginBottom: SPACING.md,
  },
  typeText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
    marginLeft: SPACING.sm,
  },
  rewardsSection: {
    marginBottom: SPACING.md,
  },
  penaltiesSection: {
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
    marginBottom: SPACING.sm,
  },
  rewardsList: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: SPACING.sm,
  },
  rewardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  rewardText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
    marginLeft: SPACING.sm,
  },
  closeButton: {
    backgroundColor: COLORS.dark,
    borderRadius: 8,
    padding: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  closeButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.white,
  },
});
