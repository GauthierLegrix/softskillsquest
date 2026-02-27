import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
  FlatList,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../src/services/api';
import { useGameStore } from '../src/store/gameStore';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';

const { width } = Dimensions.get('window');

interface Collaborator {
  id: string;
  user_id: string;
  username: string;
  email: string;
  avatar: string;
  level: number;
  xp: number;
  career_level: string;
  career_title: string;
  quests_completed: number;
  challenges_completed: number;
  challenges_failed: number;
  avg_skill: number;
  stress: number;
  last_login: string | null;
  created_at: string | null;
}

interface Notification {
  type: string;
  player_id: string;
  username: string;
  message: string;
  timestamp: string;
  icon: string;
}

// Skill labels mapping
const skillLabels: { [key: string]: string } = {
  communication: 'Communication',
  leadership: 'Leadership',
  resilience: 'Résilience',
  influence: 'Influence',
  organisation: 'Organisation',
  relationnel: 'Relationnel',
  analyse: 'Analyse',
  adaptabilite: 'Adaptabilité',
};

export default function RHDashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout } = useGameStore();
  
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [addEmail, setAddEmail] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [selectedCollaborator, setSelectedCollaborator] = useState<string | null>(null);
  const [collaboratorDetails, setCollaboratorDetails] = useState<any>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  
  // Stats overview
  const [totalCollaborators, setTotalCollaborators] = useState(0);
  
  useEffect(() => {
    loadDashboard();
    loadNotifications();
  }, []);
  
  const loadDashboard = async () => {
    try {
      const response = await api.get('/rh/dashboard');
      setCollaborators(response.data.collaborators);
      setTotalCollaborators(response.data.total_collaborators);
    } catch (error: any) {
      console.error('Error loading dashboard:', error);
      if (error.response?.status === 403) {
        Alert.alert('Accès refusé', 'Vous n\'êtes pas autorisé à accéder à ce tableau de bord.');
        router.replace('/');
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  const loadNotifications = async () => {
    try {
      const response = await api.get('/rh/notifications');
      setNotifications(response.data.notifications);
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  };
  
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadDashboard(), loadNotifications()]);
    setRefreshing(false);
  }, []);
  
  const handleAddCollaborator = async () => {
    if (!addEmail.trim()) {
      setAddError('Veuillez entrer une adresse email');
      return;
    }
    
    setIsAdding(true);
    setAddError('');
    
    try {
      await api.post('/rh/add-collaborator', { email: addEmail.trim() });
      setShowAddModal(false);
      setAddEmail('');
      loadDashboard();
      Alert.alert('Succès', 'Collaborateur ajouté avec succès');
    } catch (error: any) {
      setAddError(error.response?.data?.detail || 'Erreur lors de l\'ajout');
    } finally {
      setIsAdding(false);
    }
  };
  
  const handleRemoveCollaborator = async (playerId: string, username: string) => {
    Alert.alert(
      'Confirmer',
      `Voulez-vous retirer ${username} de votre suivi ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Retirer',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/rh/collaborator/${playerId}`);
              loadDashboard();
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de retirer ce collaborateur');
            }
          },
        },
      ]
    );
  };
  
  const loadCollaboratorDetails = async (playerId: string) => {
    setSelectedCollaborator(playerId);
    setLoadingDetails(true);
    
    try {
      const response = await api.get(`/rh/collaborator/${playerId}`);
      setCollaboratorDetails(response.data);
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de charger les détails');
      setSelectedCollaborator(null);
    } finally {
      setLoadingDetails(false);
    }
  };
  
  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };
  
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Jamais';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  
  const getStressColor = (stress: number) => {
    if (stress > 70) return COLORS.error;
    if (stress > 40) return COLORS.warning;
    return COLORS.success;
  };
  
  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement du tableau de bord...</Text>
      </View>
    );
  }
  
  // Collaborator Details Modal
  if (selectedCollaborator && collaboratorDetails) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.detailsHeader}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => {
              setSelectedCollaborator(null);
              setCollaboratorDetails(null);
            }}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.dark} />
          </TouchableOpacity>
          <Text style={styles.detailsTitle}>{collaboratorDetails.username}</Text>
          <TouchableOpacity 
            style={styles.removeButton}
            onPress={() => handleRemoveCollaborator(selectedCollaborator, collaboratorDetails.username)}
          >
            <Ionicons name="trash-outline" size={20} color={COLORS.error} />
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.detailsScroll} showsVerticalScrollIndicator={false}>
          {/* Profile Card */}
          <View style={styles.detailsCard}>
            <View style={styles.profileRow}>
              <View style={styles.avatarCircle}>
                <Ionicons name="person" size={40} color={COLORS.dark} />
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{collaboratorDetails.username}</Text>
                <Text style={styles.profileEmail}>{collaboratorDetails.email}</Text>
                <View style={styles.careerBadge}>
                  <Text style={styles.careerBadgeText}>{collaboratorDetails.career_title}</Text>
                </View>
              </View>
            </View>
            
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{collaboratorDetails.level}</Text>
                <Text style={styles.statLabel}>Niveau</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{collaboratorDetails.global_xp}</Text>
                <Text style={styles.statLabel}>XP Total</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: getStressColor(collaboratorDetails.stress) }]}>
                  {collaboratorDetails.stress}%
                </Text>
                <Text style={styles.statLabel}>Stress</Text>
              </View>
            </View>
          </View>
          
          {/* Skills Card */}
          <View style={styles.detailsCard}>
            <Text style={styles.cardTitle}>Compétences</Text>
            {Object.entries(collaboratorDetails.stats || {}).map(([skill, value]) => (
              <View key={skill} style={styles.skillRow}>
                <Text style={styles.skillName}>{skillLabels[skill] || skill}</Text>
                <View style={styles.skillBarBg}>
                  <View 
                    style={[styles.skillBarFill, { width: `${Math.min(100, Number(value))}%` }]} 
                  />
                </View>
                <Text style={styles.skillValue}>{String(value)}</Text>
              </View>
            ))}
          </View>
          
          {/* Quiz Results */}
          {collaboratorDetails.quiz_completed && collaboratorDetails.quiz_results && (
            <View style={styles.detailsCard}>
              <Text style={styles.cardTitle}>Résultats du Quiz Initial</Text>
              {Object.entries(collaboratorDetails.quiz_results).map(([skill, result]: [string, any]) => (
                <View key={skill} style={styles.quizResultRow}>
                  <Text style={styles.quizSkill}>{skillLabels[skill] || skill}</Text>
                  <Text style={styles.quizLevel}>{result.level} {result.emoji}</Text>
                  <Text style={styles.quizScore}>{result.score} pts</Text>
                </View>
              ))}
            </View>
          )}
          
          {/* Quests Progress */}
          <View style={styles.detailsCard}>
            <Text style={styles.cardTitle}>Progression des Quêtes</Text>
            {collaboratorDetails.quests?.length > 0 ? (
              collaboratorDetails.quests.map((quest: any) => (
                <View key={quest.quest_id} style={styles.questRow}>
                  <View style={styles.questInfo}>
                    <Text style={styles.questTitle}>{quest.title}</Text>
                    <Text style={styles.questDate}>
                      {quest.completed_at ? `Terminée le ${formatDate(quest.completed_at)}` : 'En cours'}
                    </Text>
                  </View>
                  <View style={[
                    styles.questStatus, 
                    { backgroundColor: quest.status === 'completed' ? COLORS.success : COLORS.warning }
                  ]}>
                    <Text style={styles.questStatusText}>
                      {quest.status === 'completed' ? 'Terminée' : 'En cours'}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>Aucune quête commencée</Text>
            )}
          </View>
          
          {/* Challenges Progress */}
          <View style={styles.detailsCard}>
            <Text style={styles.cardTitle}>Historique des Défis</Text>
            {collaboratorDetails.challenges?.length > 0 ? (
              collaboratorDetails.challenges.map((challenge: any) => (
                <View key={challenge.challenge_id} style={styles.challengeRow}>
                  <View style={styles.challengeInfo}>
                    <Text style={styles.challengeTitle}>{challenge.title}</Text>
                    <Text style={styles.challengeDate}>
                      {challenge.messages_used} messages utilisés
                    </Text>
                  </View>
                  <View style={[
                    styles.challengeStatus, 
                    { backgroundColor: challenge.status === 'completed' ? COLORS.success : COLORS.error }
                  ]}>
                    <Text style={styles.challengeStatusText}>
                      {challenge.status === 'completed' ? 'Réussi' : 'Échoué'}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>Aucun défi réalisé</Text>
            )}
          </View>
          
          {/* Inventory & Badges */}
          <View style={styles.detailsCard}>
            <Text style={styles.cardTitle}>Badges Obtenus</Text>
            {collaboratorDetails.badges?.length > 0 ? (
              <View style={styles.badgesGrid}>
                {collaboratorDetails.badges.map((badge: any) => (
                  <View key={badge.badge_id} style={styles.badgeItem}>
                    <Ionicons name="ribbon" size={24} color={COLORS.primary} />
                    <Text style={styles.badgeName}>{badge.name}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.emptyText}>Aucun badge obtenu</Text>
            )}
          </View>
          
          {/* Activity */}
          <View style={styles.detailsCard}>
            <Text style={styles.cardTitle}>Activité</Text>
            <View style={styles.activityRow}>
              <Ionicons name="calendar" size={18} color={COLORS.textSecondary} />
              <Text style={styles.activityText}>
                Inscrit le {formatDate(collaboratorDetails.created_at)}
              </Text>
            </View>
            <View style={styles.activityRow}>
              <Ionicons name="time" size={18} color={COLORS.textSecondary} />
              <Text style={styles.activityText}>
                Dernière connexion : {formatDate(collaboratorDetails.last_login)}
              </Text>
            </View>
            <View style={styles.activityRow}>
              <Ionicons name="flame" size={18} color={COLORS.warning} />
              <Text style={styles.activityText}>
                Série de connexions : {collaboratorDetails.login_streak} jours
              </Text>
            </View>
          </View>
          
          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    );
  }
  
  // Main Dashboard View
  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Bonjour,</Text>
          <Text style={styles.username}>{user?.username || 'Responsable RH'}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={styles.notifButton}
            onPress={() => setShowNotifications(true)}
          >
            <Ionicons name="notifications" size={24} color={COLORS.dark} />
            {notifications.length > 0 && (
              <View style={styles.notifBadge}>
                <Text style={styles.notifBadgeText}>{Math.min(99, notifications.length)}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color={COLORS.dark} />
          </TouchableOpacity>
        </View>
      </View>
      
      {/* Stats Overview */}
      <View style={styles.overviewRow}>
        <View style={[styles.overviewCard, { backgroundColor: COLORS.primary }]}>
          <Ionicons name="people" size={28} color={COLORS.white} />
          <Text style={styles.overviewValue}>{totalCollaborators}</Text>
          <Text style={styles.overviewLabel}>Collaborateurs</Text>
        </View>
        <View style={[styles.overviewCard, { backgroundColor: COLORS.success }]}>
          <Ionicons name="trophy" size={28} color={COLORS.white} />
          <Text style={styles.overviewValue}>
            {collaborators.reduce((acc, c) => acc + c.quests_completed, 0)}
          </Text>
          <Text style={styles.overviewLabel}>Quêtes terminées</Text>
        </View>
      </View>
      
      {/* Collaborators List */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Mes Collaborateurs</Text>
        <TouchableOpacity 
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <Ionicons name="add" size={20} color={COLORS.white} />
          <Text style={styles.addButtonText}>Ajouter</Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView 
        style={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {collaborators.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyTitle}>Aucun collaborateur</Text>
            <Text style={styles.emptySubtitle}>
              Ajoutez des collaborateurs pour suivre leur progression
            </Text>
          </View>
        ) : (
          collaborators.map((collab) => (
            <TouchableOpacity 
              key={collab.id}
              style={styles.collaboratorCard}
              onPress={() => loadCollaboratorDetails(collab.id)}
            >
              <View style={styles.collabAvatar}>
                <Ionicons name="person" size={28} color={COLORS.dark} />
              </View>
              <View style={styles.collabInfo}>
                <Text style={styles.collabName}>{collab.username}</Text>
                <Text style={styles.collabEmail}>{collab.email}</Text>
                <View style={styles.collabStats}>
                  <View style={styles.collabStatItem}>
                    <Text style={styles.collabStatValue}>Niv. {collab.level}</Text>
                  </View>
                  <View style={styles.collabStatItem}>
                    <Ionicons name="trophy" size={12} color={COLORS.success} />
                    <Text style={styles.collabStatValue}>{collab.quests_completed}</Text>
                  </View>
                  <View style={styles.collabStatItem}>
                    <Ionicons name="pulse" size={12} color={getStressColor(collab.stress)} />
                    <Text style={[styles.collabStatValue, { color: getStressColor(collab.stress) }]}>
                      {collab.stress}%
                    </Text>
                  </View>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
      
      {/* Add Collaborator Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Ajouter un collaborateur</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.dark} />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.modalDescription}>
              Entrez l'adresse email du collaborateur à suivre. Il doit déjà avoir un compte.
            </Text>
            
            {addError ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={COLORS.error} />
                <Text style={styles.errorText}>{addError}</Text>
              </View>
            ) : null}
            
            <View style={styles.inputContainer}>
              <Ionicons name="mail" size={20} color={COLORS.textSecondary} />
              <TextInput
                style={styles.input}
                placeholder="email@exemple.com"
                placeholderTextColor={COLORS.textSecondary}
                value={addEmail}
                onChangeText={setAddEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            
            <TouchableOpacity 
              style={[styles.submitButton, isAdding && styles.submitButtonDisabled]}
              onPress={handleAddCollaborator}
              disabled={isAdding}
            >
              {isAdding ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons name="add" size={20} color={COLORS.white} />
                  <Text style={styles.submitButtonText}>Ajouter</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      
      {/* Notifications Modal */}
      <Modal
        visible={showNotifications}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNotifications(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Notifications</Text>
              <TouchableOpacity onPress={() => setShowNotifications(false)}>
                <Ionicons name="close" size={24} color={COLORS.dark} />
              </TouchableOpacity>
            </View>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              {notifications.length === 0 ? (
                <View style={styles.emptyNotifications}>
                  <Ionicons name="notifications-off-outline" size={48} color={COLORS.textSecondary} />
                  <Text style={styles.emptyNotifText}>Aucune notification récente</Text>
                </View>
              ) : (
                notifications.map((notif, index) => (
                  <TouchableOpacity 
                    key={index}
                    style={styles.notifItem}
                    onPress={() => {
                      setShowNotifications(false);
                      loadCollaboratorDetails(notif.player_id);
                    }}
                  >
                    <View style={[
                      styles.notifIcon,
                      { backgroundColor: notif.type.includes('failed') ? `${COLORS.error}20` : `${COLORS.success}20` }
                    ]}>
                      <Ionicons 
                        name={notif.icon as any} 
                        size={20} 
                        color={notif.type.includes('failed') ? COLORS.error : COLORS.success} 
                      />
                    </View>
                    <View style={styles.notifContent}>
                      <Text style={styles.notifMessage}>{notif.message}</Text>
                      <Text style={styles.notifTime}>{formatDate(notif.timestamp)}</Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  greeting: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  username: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xl,
    color: COLORS.dark,
  },
  headerActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  notifButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notifBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notifBadgeText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 10,
    color: COLORS.white,
  },
  logoutButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Overview
  overviewRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  overviewCard: {
    flex: 1,
    padding: SPACING.md,
    borderRadius: 16,
    alignItems: 'center',
  },
  overviewValue: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 28,
    color: COLORS.white,
    marginTop: SPACING.xs,
  },
  overviewLabel: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  
  // Section
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.dark,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dark,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: 20,
    gap: 4,
  },
  addButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 12,
    color: COLORS.white,
  },
  
  // List
  listContainer: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  collaboratorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: 16,
    marginBottom: SPACING.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  collabAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  collabInfo: {
    flex: 1,
  },
  collabName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
  },
  collabEmail: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 12,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  collabStats: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  collabStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  collabStatValue: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  
  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xl * 2,
  },
  emptyTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.dark,
    marginTop: SPACING.md,
  },
  emptySubtitle: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.dark,
  },
  modalDescription: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 12,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  input: {
    flex: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dark,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    gap: SPACING.xs,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.white,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${COLORS.error}15`,
    padding: SPACING.sm,
    borderRadius: 8,
    marginBottom: SPACING.md,
    gap: SPACING.xs,
  },
  errorText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 12,
    color: COLORS.error,
    flex: 1,
  },
  
  // Notifications
  emptyNotifications: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyNotifText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.backgroundLight,
  },
  notifIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  notifContent: {
    flex: 1,
  },
  notifMessage: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
  },
  notifTime: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  
  // Details View
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailsTitle: {
    flex: 1,
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.dark,
    marginLeft: SPACING.md,
  },
  removeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: `${COLORS.error}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailsScroll: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  detailsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  avatarCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.dark,
  },
  profileEmail: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  careerBadge: {
    backgroundColor: COLORS.primary,
    paddingVertical: 4,
    paddingHorizontal: SPACING.sm,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginTop: SPACING.xs,
  },
  careerBadgeText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 11,
    color: COLORS.white,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.backgroundLight,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xl,
    color: COLORS.dark,
  },
  statLabel: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  cardTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
    marginBottom: SPACING.md,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  skillName: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 12,
    color: COLORS.dark,
    width: 90,
  },
  skillBarBg: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 3,
    marginHorizontal: SPACING.sm,
    overflow: 'hidden',
  },
  skillBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  skillValue: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 12,
    color: COLORS.dark,
    width: 24,
    textAlign: 'right',
  },
  quizResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.backgroundLight,
  },
  quizSkill: {
    flex: 1,
    fontFamily: 'Montserrat_500Medium',
    fontSize: 12,
    color: COLORS.dark,
  },
  quizLevel: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 12,
    color: COLORS.textSecondary,
    marginRight: SPACING.sm,
  },
  quizScore: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 12,
    color: COLORS.primary,
  },
  questRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.backgroundLight,
  },
  questInfo: {
    flex: 1,
  },
  questTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
  },
  questDate: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  questStatus: {
    paddingVertical: 4,
    paddingHorizontal: SPACING.sm,
    borderRadius: 8,
  },
  questStatusText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 10,
    color: COLORS.white,
  },
  challengeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.backgroundLight,
  },
  challengeInfo: {
    flex: 1,
  },
  challengeTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
  },
  challengeDate: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  challengeStatus: {
    paddingVertical: 4,
    paddingHorizontal: SPACING.sm,
    borderRadius: 8,
  },
  challengeStatusText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 10,
    color: COLORS.white,
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  badgeItem: {
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    padding: SPACING.sm,
    borderRadius: 12,
    minWidth: 80,
  },
  badgeName: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 10,
    color: COLORS.dark,
    marginTop: 4,
    textAlign: 'center',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  activityText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  emptyText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: SPACING.md,
  },
});
