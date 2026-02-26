import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
  Modal,
  Platform,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGameStore } from '../src/store/gameStore';
import { TopDownAvatar } from '../src/components/TopDownAvatar';
import { StatsBar } from '../src/components/StatsBar';
import { StressMeter } from '../src/components/StressMeter';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';
import api from '../src/services/api';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// PDF Resource URL (placeholder - to be replaced with actual files later)
const RESOURCE_PDF_URL = 'https://customer-assets.emergentagent.com/job_51728df2-e6e1-4077-bddf-921b52de7171/artifacts/fhs9mbtr_Tableau_%20Note%2026000043_17022026.pdf';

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

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { player, npcs, loadPlayer, saveGame } = useGameStore();
  const [activeTab, setActiveTab] = useState<'stats' | 'relations' | 'inventory'>('stats');
  const [isSaving, setIsSaving] = useState(false);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [showBadgeModal, setShowBadgeModal] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<any>(null);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [selectedResource, setSelectedResource] = useState<any>(null);
  const [isPdfLoading, setIsPdfLoading] = useState(true);
  const [isSharing, setIsSharing] = useState(false);
  const [careerInfo, setCareerInfo] = useState<any>(null);
  const [showPromotionModal, setShowPromotionModal] = useState(false);
  const [promotionResult, setPromotionResult] = useState<any>(null);
  const [showAllStats, setShowAllStats] = useState(false);

  useEffect(() => {
    loadPlayer();
    loadCareerInfo();
  }, []);

  const loadCareerInfo = async () => {
    try {
      const response = await api.get('/career');
      setCareerInfo(response.data);
    } catch (error) {
      console.error('Error loading career info:', error);
    }
  };

  const checkPromotion = async () => {
    try {
      const response = await api.post('/career/check-promotion');
      if (response.data.promoted) {
        setPromotionResult(response.data);
        setShowPromotionModal(true);
        loadCareerInfo(); // Reload career info
        loadPlayer(); // Reload player data
      }
    } catch (error) {
      console.error('Error checking promotion:', error);
    }
  };

  // Load avatar from player data
  useEffect(() => {
    if (player?.avatar_url) {
      setAvatarUri(player.avatar_url);
    }
  }, [player]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await saveGame();
      Alert.alert('Succès', 'Partie sauvegardée !');
    } catch (error) {
      Alert.alert('Erreur', 'Erreur lors de la sauvegarde');
    } finally {
      setIsSaving(false);
    }
  };

  // Pick image from gallery
  const pickImageFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', 'Nous avons besoin de la permission pour accéder à ta galerie.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
      setShowAvatarModal(false);
      // Save to backend
      await updateAvatar(result.assets[0].uri);
    }
  };

  // Take photo with camera
  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', 'Nous avons besoin de la permission pour utiliser la caméra.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
      setShowAvatarModal(false);
      // Save to backend
      await updateAvatar(result.assets[0].uri);
    }
  };

  // Update avatar on backend
  const updateAvatar = async (uri: string) => {
    try {
      await api.put('/player/avatar', { avatar_url: uri });
    } catch (error) {
      console.error('Error updating avatar:', error);
    }
  };

  // Handle logout
  const { logout } = useGameStore();
  
  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'Es-tu sûr de vouloir te déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Déconnexion', 
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/welcome');
          }
        },
      ]
    );
  };

  // Handle resource click - open PDF viewer modal
  const handleResourceClick = (item: any) => {
    setSelectedResource(item);
    setIsPdfLoading(true);
    setShowPdfModal(true);
  };

  // Handle share from PDF viewer
  const handleSharePdf = async () => {
    if (!selectedResource) return;
    
    setIsSharing(true);
    try {
      // Download PDF to local cache
      const filename = `${selectedResource.name.replace(/\s+/g, '_')}.pdf`;
      const fileUri = FileSystem.cacheDirectory + filename;
      
      const downloadResult = await FileSystem.downloadAsync(
        RESOURCE_PDF_URL,
        fileUri
      );
      
      if (downloadResult.status !== 200) {
        Alert.alert('Erreur', 'Impossible de télécharger le document');
        setIsSharing(false);
        return;
      }
      
      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      
      if (isAvailable) {
        await Sharing.shareAsync(downloadResult.uri, {
          mimeType: 'application/pdf',
          dialogTitle: selectedResource.name,
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('Partage non disponible', 'Le partage n\'est pas disponible sur cet appareil');
      }
    } catch (error) {
      console.error('Error sharing resource:', error);
      Alert.alert('Erreur', 'Une erreur est survenue lors du partage');
    } finally {
      setIsSharing(false);
    }
  };

  if (!player) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  const getNPCById = (npcId: string) => npcs.find(n => n.npc_id === npcId);

  const getRelationColor = (score: number) => {
    if (score >= 50) return COLORS.success;
    if (score >= 20) return '#8BC34A';
    if (score >= -19) return COLORS.warning;
    if (score >= -49) return '#FF9800';
    return COLORS.error;
  };

  const getRelationLabel = (score: number) => {
    if (score >= 81) return 'Mentor';
    if (score >= 50) return 'Allié';
    if (score >= 20) return 'Coopératif';
    if (score >= -19) return 'Neutre';
    if (score >= -49) return 'Méfiant';
    return 'Hostile';
  };

  const statIcons: Record<string, string> = {
    communication: 'chatbubble',
    leadership: 'trophy',
    resilience: 'shield',
    influence: 'flash',
    organisation: 'calendar',
    relationnel: 'people',
    analyse: 'analytics',
    adaptabilite: 'sync',
  };

  const statColors: Record<string, string> = {
    communication: COLORS.primary,
    leadership: COLORS.primary,
    resilience: COLORS.info,
    influence: COLORS.warning,
    organisation: '#9C27B0',
    relationnel: '#E91E63',
    analyse: COLORS.info,
    adaptabilite: COLORS.success,
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mon Profil</Text>
        <TouchableOpacity onPress={handleSave} disabled={isSaving}>
          {isSaving ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <Ionicons name="save" size={24} color={COLORS.primary} />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero Section - Compact */}
        <View style={styles.heroSection}>
          <TouchableOpacity onPress={() => setShowAvatarModal(true)} style={styles.avatarContainer}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
            ) : (
              <TopDownAvatar color={COLORS.primary} size={70} isPlayer />
            )}
            <View style={styles.avatarEditBadge}>
              <Ionicons name="camera" size={12} color={COLORS.background} />
            </View>
          </TouchableOpacity>
          <View style={styles.heroInfo}>
            <Text style={styles.playerName}>{player.avatar_name}</Text>
            {careerInfo && (
              <View style={styles.careerBadge}>
                <Ionicons name="briefcase" size={12} color={COLORS.dark} />
                <Text style={styles.careerBadgeText}>{careerInfo.current_level.title}</Text>
              </View>
            )}
            <View style={styles.levelXpRow}>
              <View style={styles.levelBadge}>
                <Text style={styles.levelText}>Niv. {player.level}</Text>
              </View>
              <Text style={styles.xpText}>{player.xp} XP</Text>
            </View>
          </View>
        </View>

        {/* KEY SKILLS - PROMINENT SECTION */}
        {careerInfo && careerInfo.current_level?.key_skills && (
          <View style={styles.keySkillsCard}>
            <View style={styles.keySkillsHeader}>
              <Ionicons name="star" size={18} color={COLORS.primary} />
              <Text style={styles.keySkillsTitle}>Compétences clés pour {careerInfo.current_level.title}</Text>
            </View>
            <View style={styles.keySkillsGrid}>
              {careerInfo.current_level.key_skills.map((skill: string) => {
                const skillValue = player.stats[skill] || 0;
                const skillColor = statColors[skill] || COLORS.primary;
                const skillIcon = statIcons[skill] || 'star';
                return (
                  <View key={skill} style={styles.keySkillItem}>
                    <View style={[styles.keySkillIconCircle, { backgroundColor: `${skillColor}15` }]}>
                      <Ionicons name={skillIcon as any} size={20} color={skillColor} />
                    </View>
                    <View style={styles.keySkillInfo}>
                      <View style={styles.keySkillNameRow}>
                        <Text style={styles.keySkillName}>
                          {skill.charAt(0).toUpperCase() + skill.slice(1)}
                        </Text>
                        <Text style={[styles.keySkillValue, { color: skillColor }]}>{skillValue}</Text>
                      </View>
                      <View style={styles.keySkillBarBg}>
                        <View 
                          style={[
                            styles.keySkillBarFill, 
                            { width: `${Math.min(100, skillValue)}%`, backgroundColor: skillColor }
                          ]} 
                        />
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Quick Stats Row - Stress & Progress */}
        <View style={styles.quickStatsRow}>
          {/* Stress */}
          <View style={styles.quickStatCard}>
            <View style={styles.quickStatHeader}>
              <Ionicons 
                name="pulse" 
                size={16} 
                color={player.stress > 70 ? COLORS.error : player.stress > 40 ? COLORS.warning : COLORS.success} 
              />
              <Text style={styles.quickStatLabel}>Stress</Text>
            </View>
            <Text style={[
              styles.quickStatValue,
              { color: player.stress > 70 ? COLORS.error : player.stress > 40 ? COLORS.warning : COLORS.success }
            ]}>{player.stress}%</Text>
            <View style={styles.quickStatBarBg}>
              <View 
                style={[
                  styles.quickStatBarFill, 
                  { 
                    width: `${player.stress}%`, 
                    backgroundColor: player.stress > 70 ? COLORS.error : player.stress > 40 ? COLORS.warning : COLORS.success 
                  }
                ]} 
              />
            </View>
          </View>

          {/* Reputation */}
          <View style={styles.quickStatCard}>
            <View style={styles.quickStatHeader}>
              <Ionicons name="people" size={16} color={COLORS.info} />
              <Text style={styles.quickStatLabel}>Réputation</Text>
            </View>
            <Text style={[styles.quickStatValue, { color: COLORS.info }]}>
              {player.reputation?.interne || 0}
            </Text>
            <View style={styles.quickStatBarBg}>
              <View 
                style={[
                  styles.quickStatBarFill, 
                  { width: `${Math.min(100, player.reputation?.interne || 0)}%`, backgroundColor: COLORS.info }
                ]} 
              />
            </View>
          </View>
        </View>

        {/* Career Progression */}
        {careerInfo && careerInfo.promotion && careerInfo.next_level && (
          <View style={styles.progressionCard}>
            <View style={styles.progressionHeader}>
              <View style={styles.progressionTitleRow}>
                <Ionicons name="trending-up" size={16} color={COLORS.primary} />
                <Text style={styles.progressionTitle}>Prochaine promotion</Text>
              </View>
              <View style={styles.progressionNextBadge}>
                <Text style={styles.progressionNextText}>{careerInfo.next_level.title}</Text>
              </View>
            </View>
            <View style={styles.progressionBarBg}>
              <View 
                style={[
                  styles.progressionBarFill, 
                  { 
                    width: `${Math.min(100, (careerInfo.promotion.score / careerInfo.promotion.threshold) * 100)}%`,
                    backgroundColor: careerInfo.promotion.eligible ? COLORS.success : COLORS.primary
                  }
                ]} 
              />
            </View>
            <View style={styles.progressionScoreRow}>
              <Text style={styles.progressionScore}>
                {careerInfo.promotion.score.toFixed(0)} / {careerInfo.promotion.threshold} pts
              </Text>
              {careerInfo.promotion.eligible && (
                <TouchableOpacity style={styles.promotionBtn} onPress={checkPromotion}>
                  <Text style={styles.promotionBtnText}>Postuler</Text>
                  <Ionicons name="arrow-forward" size={14} color={COLORS.dark} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Other Stats - Collapsible */}
        <TouchableOpacity 
          style={styles.otherStatsToggle}
          onPress={() => setShowAllStats(!showAllStats)}
        >
          <Text style={styles.otherStatsToggleText}>
            {showAllStats ? 'Masquer' : 'Voir'} toutes les compétences
          </Text>
          <Ionicons 
            name={showAllStats ? 'chevron-up' : 'chevron-down'} 
            size={18} 
            color={COLORS.textSecondary} 
          />
        </TouchableOpacity>

        {showAllStats && (
          <View style={styles.allStatsCard}>
            {Object.entries(player.stats).map(([stat, value]) => {
              const isKeySkill = careerInfo?.current_level?.key_skills?.includes(stat);
              if (isKeySkill) return null; // Already shown above
              return (
                <View key={stat} style={styles.miniStatRow}>
                  <View style={[styles.miniStatIcon, { backgroundColor: `${statColors[stat]}15` }]}>
                    <Ionicons name={statIcons[stat] as any} size={14} color={statColors[stat]} />
                  </View>
                  <Text style={styles.miniStatName}>{stat.charAt(0).toUpperCase() + stat.slice(1)}</Text>
                  <View style={styles.miniStatBarBg}>
                    <View 
                      style={[styles.miniStatBarFill, { width: `${value}%`, backgroundColor: statColors[stat] }]} 
                    />
                  </View>
                  <Text style={[styles.miniStatValue, { color: statColors[stat] }]}>{value}</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Tabs - Relations / Inventaire */}
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'relations' && styles.tabActive]}
            onPress={() => setActiveTab('relations')}
          >
            <Ionicons 
              name="people" 
              size={18} 
              color={activeTab === 'relations' ? COLORS.primary : '#888'} 
            />
            <Text style={[styles.tabText, activeTab === 'relations' && styles.tabTextActive]}>
              Relations
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'inventory' && styles.tabActive]}
            onPress={() => setActiveTab('inventory')}
          >
            <Ionicons 
              name="cube" 
              size={18} 
              color={activeTab === 'inventory' ? COLORS.primary : '#888'} 
            />
            <Text style={[styles.tabText, activeTab === 'inventory' && styles.tabTextActive]}>
              Inventaire
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab Content */}

        {activeTab === 'relations' && (
          <View style={styles.tabContent}>
            {player.relationships.map((rel) => {
              const npc = getNPCById(rel.npc_id);
              if (!npc) return null;
              
              const npcSprite = NPC_SPRITES[rel.npc_id];
              
              return (
                <View key={rel.npc_id} style={styles.relationCard}>
                  {npcSprite ? (
                    <Image source={npcSprite} style={styles.relationAvatar} />
                  ) : (
                    <TopDownAvatar color={npc.avatar_color} size={48} />
                  )}
                  <View style={styles.relationInfo}>
                    <Text style={styles.relationName}>{npc.name}</Text>
                    <Text style={styles.relationRole}>{npc.role}</Text>
                    <View style={styles.relationScoreRow}>
                      <View 
                        style={[
                          styles.relationBadge, 
                          { backgroundColor: `${getRelationColor(rel.relationship_score)}20` }
                        ]}
                      >
                        <Text 
                          style={[
                            styles.relationLabel, 
                            { color: getRelationColor(rel.relationship_score) }
                          ]}
                        >
                          {getRelationLabel(rel.relationship_score)}
                        </Text>
                      </View>
                      <Text style={styles.relationScore}>
                        {rel.relationship_score > 0 ? '+' : ''}{rel.relationship_score}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {activeTab === 'inventory' && (
          <View style={styles.tabContent}>
            {/* Ressources Section */}
            <View style={styles.inventorySection}>
              <Text style={styles.inventorySectionTitle}>Ressources</Text>
              {player.inventory.length === 0 ? (
                <View style={styles.emptyStateSmall}>
                  <Ionicons name="folder-open-outline" size={32} color="#606060" />
                  <Text style={styles.emptyTextSmall}>Aucune ressource</Text>
                </View>
              ) : (
                player.inventory.map((item, index) => (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.inventoryItem}
                    onPress={() => handleResourceClick(item)}
                  >
                    <View style={styles.itemIconContainer}>
                      <Ionicons name="document-text" size={20} color={COLORS.primary} />
                    </View>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.itemDesc}>{item.description}</Text>
                    </View>
                    <View style={styles.resourceActions}>
                      <Ionicons name="eye-outline" size={20} color={COLORS.primary} />
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>

            {/* Badges Section */}
            <View style={styles.inventorySection}>
              <Text style={styles.inventorySectionTitle}>Badges</Text>
              {player.badges.length === 0 ? (
                <View style={styles.emptyStateSmall}>
                  <Ionicons name="ribbon-outline" size={32} color="#606060" />
                  <Text style={styles.emptyTextSmall}>Aucun badge</Text>
                </View>
              ) : (
                player.badges.map((badge, index) => (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.inventoryItem}
                    onPress={() => {
                      setSelectedBadge(badge);
                      setShowBadgeModal(true);
                    }}
                  >
                    <View style={[styles.itemIconContainer, { backgroundColor: 'rgba(255, 152, 0, 0.2)' }]}>
                      <Ionicons name="ribbon" size={20} color="#FF9800" />
                    </View>
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName}>{badge.name}</Text>
                      <Text style={styles.itemDesc}>{badge.description}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#808080" />
                  </TouchableOpacity>
                ))
              )}
            </View>
          </View>
        )}

        {/* Settings Button */}
        <TouchableOpacity style={styles.settingsButton} onPress={() => router.push('/settings')}>
          <Ionicons name="settings-outline" size={22} color={COLORS.dark} />
          <Text style={styles.settingsText}>Mes paramètres</Text>
        </TouchableOpacity>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color={COLORS.error} />
          <Text style={styles.logoutText}>Déconnexion</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Avatar Change Modal */}
      <Modal
        visible={showAvatarModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAvatarModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Changer ton avatar</Text>
            
            <TouchableOpacity style={styles.modalOption} onPress={takePhoto}>
              <Ionicons name="camera" size={28} color={COLORS.primary} />
              <Text style={styles.modalOptionText}>Prendre une photo</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.modalOption} onPress={pickImageFromGallery}>
              <Ionicons name="images" size={28} color={COLORS.info} />
              <Text style={styles.modalOptionText}>Choisir dans la galerie</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.modalCancel} 
              onPress={() => setShowAvatarModal(false)}
            >
              <Text style={styles.modalCancelText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Badge Details Modal */}
      <Modal
        visible={showBadgeModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowBadgeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.badgeModalContent}>
            {selectedBadge && (
              <>
                {/* Header */}
                <View style={styles.badgeModalHeader}>
                  <View style={styles.badgeModalIcon}>
                    <Ionicons name="ribbon" size={40} color="#FF9800" />
                  </View>
                  <Text style={styles.badgeModalTitle}>{selectedBadge.name}</Text>
                  <Text style={styles.badgeModalDesc}>{selectedBadge.description}</Text>
                </View>

                {/* Quest Info */}
                {selectedBadge.quest_title && (
                  <View style={styles.badgeQuestSection}>
                    <Text style={styles.badgeSectionTitle}>Quête complétée</Text>
                    <View style={styles.badgeQuestCard}>
                      <Ionicons name="flag" size={20} color={COLORS.primary} />
                      <Text style={styles.badgeQuestName}>{selectedBadge.quest_title}</Text>
                    </View>
                  </View>
                )}

                {/* XP Earned */}
                {selectedBadge.xp_earned && (
                  <View style={styles.badgeRewardSection}>
                    <Text style={styles.badgeSectionTitle}>Récompenses obtenues</Text>
                    <View style={styles.badgeRewardsRow}>
                      <View style={styles.badgeRewardItem}>
                        <Ionicons name="star" size={24} color={COLORS.primary} />
                        <Text style={styles.badgeRewardValue}>+{selectedBadge.xp_earned} XP</Text>
                      </View>
                    </View>
                  </View>
                )}

                {/* Skills Touched */}
                {selectedBadge.skills_touched && selectedBadge.skills_touched.length > 0 && (
                  <View style={styles.badgeSkillsSection}>
                    <Text style={styles.badgeSectionTitle}>Compétences développées</Text>
                    {selectedBadge.skills_touched.map((skill: any, index: number) => (
                      <View key={index} style={styles.badgeSkillItem}>
                        <Ionicons name="trending-up" size={16} color={COLORS.green} />
                        <Text style={styles.badgeSkillName}>{skill.label}</Text>
                        <Text style={styles.badgeSkillLevel}>{skill.level_hint}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* Debrief Tip */}
                {selectedBadge.next_tip && (
                  <View style={styles.badgeTipSection}>
                    <Ionicons name="bulb" size={20} color={COLORS.primary} />
                    <Text style={styles.badgeTipText}>{selectedBadge.next_tip}</Text>
                  </View>
                )}

                {/* Obtained Date */}
                {selectedBadge.obtained_at && (
                  <Text style={styles.badgeObtainedDate}>
                    Obtenu le {new Date(selectedBadge.obtained_at).toLocaleDateString('fr-FR')}
                  </Text>
                )}
              </>
            )}

            <TouchableOpacity 
              style={styles.badgeModalClose} 
              onPress={() => setShowBadgeModal(false)}
            >
              <Text style={styles.badgeModalCloseText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* PDF Viewer Modal */}
      <Modal
        visible={showPdfModal}
        animationType="slide"
        onRequestClose={() => setShowPdfModal(false)}
      >
        <View style={[styles.pdfModalContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          {/* PDF Modal Header */}
          <View style={styles.pdfModalHeader}>
            <TouchableOpacity 
              onPress={() => setShowPdfModal(false)}
              style={styles.pdfHeaderButton}
            >
              <Ionicons name="close" size={24} color={COLORS.white} />
            </TouchableOpacity>
            <Text style={styles.pdfModalTitle} numberOfLines={1}>
              {selectedResource?.name || 'Document'}
            </Text>
            <TouchableOpacity 
              onPress={handleSharePdf}
              style={styles.pdfHeaderButton}
              disabled={isSharing}
            >
              {isSharing ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Ionicons name="share-outline" size={24} color={COLORS.primary} />
              )}
            </TouchableOpacity>
          </View>

          {/* PDF WebView */}
          <View style={styles.pdfWebViewContainer}>
            {isPdfLoading && (
              <View style={styles.pdfLoadingOverlay}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.pdfLoadingText}>Chargement du document...</Text>
              </View>
            )}
            <WebView
              source={{ 
                uri: Platform.OS === 'ios' 
                  ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(RESOURCE_PDF_URL)}`
                  : RESOURCE_PDF_URL 
              }}
              style={styles.pdfWebView}
              onLoadStart={() => setIsPdfLoading(true)}
              onLoadEnd={() => setIsPdfLoading(false)}
              onError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.warn('WebView error: ', nativeEvent);
                setIsPdfLoading(false);
              }}
              onHttpError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.warn('WebView HTTP error: ', nativeEvent.statusCode);
              }}
              startInLoadingState={true}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              allowFileAccess={true}
              originWhitelist={['*']}
              userAgent="Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1"
              scalesPageToFit={true}
              bounces={false}
            />
          </View>

          {/* Share Button at bottom */}
          <View style={styles.pdfModalFooter}>
            <TouchableOpacity 
              style={styles.pdfShareButton}
              onPress={handleSharePdf}
              disabled={isSharing}
            >
              {isSharing ? (
                <ActivityIndicator size="small" color={COLORS.dark} />
              ) : (
                <>
                  <Ionicons name="share-outline" size={20} color={COLORS.dark} />
                  <Text style={styles.pdfShareButtonText}>Partager le document</Text>
                </>
              )}
            </TouchableOpacity>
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
    paddingBottom: SPACING.xl,
  },
  // Hero Section
  heroSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#202020',
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatarImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#202020',
  },
  heroInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  playerName: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.white,
    marginBottom: 4,
  },
  careerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  careerBadgeText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 11,
    color: COLORS.dark,
    marginLeft: 4,
  },
  levelXpRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  levelBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginRight: SPACING.sm,
  },
  levelText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 11,
    color: COLORS.white,
  },
  xpText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 12,
    color: COLORS.primary,
  },
  // Key Skills Card
  keySkillsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  keySkillsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  keySkillsTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
    marginLeft: SPACING.xs,
    flex: 1,
  },
  keySkillsGrid: {
    gap: SPACING.sm,
  },
  keySkillItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  keySkillIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  keySkillInfo: {
    flex: 1,
  },
  keySkillNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  keySkillName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
  },
  keySkillValue: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.md,
  },
  keySkillBarBg: {
    height: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  keySkillBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  // Quick Stats Row
  quickStatsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  quickStatCard: {
    flex: 1,
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: '#e8e8e8',
  },
  quickStatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  quickStatLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 11,
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  quickStatValue: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    marginBottom: 4,
  },
  quickStatBarBg: {
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  quickStatBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  // Progression Card
  progressionCard: {
    backgroundColor: '#202020',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  progressionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  progressionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
    marginLeft: 6,
  },
  progressionNextBadge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  progressionNextText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 11,
    color: COLORS.primary,
  },
  progressionBarBg: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: SPACING.xs,
  },
  progressionBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressionScoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressionScore: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 11,
    color: '#a0a0a0',
  },
  promotionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  promotionBtnText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 11,
    color: COLORS.dark,
    marginRight: 4,
  },
  // Other Stats Toggle
  otherStatsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  otherStatsToggleText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginRight: 4,
  },
  // All Stats Card
  allStatsCard: {
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: SPACING.sm,
    marginBottom: SPACING.md,
  },
  miniStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  miniStatIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.xs,
  },
  miniStatName: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 12,
    color: COLORS.dark,
    width: 80,
  },
  miniStatBarBg: {
    flex: 1,
    height: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 2,
    overflow: 'hidden',
    marginHorizontal: SPACING.xs,
  },
  miniStatBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  miniStatValue: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 11,
    width: 28,
    textAlign: 'right',
  },
  // Tabs
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    padding: 3,
    marginBottom: SPACING.md,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: COLORS.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontFamily: 'Montserrat_500Medium',
    color: '#888',
    marginLeft: 6,
    fontSize: FONTS.sizes.sm,
  },
  tabTextActive: {
    fontFamily: 'Montserrat_600SemiBold',
    color: COLORS.dark,
  },
  tabContent: {
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: SPACING.md,
  },
  // Relations
  relationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 10,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: '#e8e8e8',
  },
  relationAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  relationInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  relationName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
  },
  relationRole: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  relationScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  relationBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  relationLabel: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  relationScore: {
    fontSize: 11,
    fontWeight: 'bold',
    color: COLORS.dark,
    marginLeft: SPACING.xs,
  },
  // Inventory
  inventorySection: {
    marginBottom: SPACING.md,
  },
  inventorySectionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
    marginBottom: SPACING.sm,
  },
  inventoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 10,
    padding: SPACING.sm,
    marginBottom: SPACING.xs,
    borderWidth: 1,
    borderColor: '#e8e8e8',
  },
  itemIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(254, 235, 23, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  itemName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
  },
  itemDesc: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  resourceActions: {
    padding: SPACING.xs,
  },
  emptyStateSmall: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  emptyTextSmall: {
    fontSize: 12,
    color: '#888',
    marginTop: SPACING.xs,
  },
  // Settings & Logout Buttons
  settingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    marginTop: SPACING.lg,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  settingsText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
    marginLeft: SPACING.sm,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(216, 40, 135, 0.08)',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 12,
    marginTop: SPACING.sm,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(216, 40, 135, 0.2)',
  },
  logoutText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.error,
    marginLeft: SPACING.sm,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.backgroundCard,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  modalTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xl,
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    padding: SPACING.md,
    borderRadius: 12,
    marginBottom: SPACING.md,
  },
  modalOptionText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textPrimary,
    marginLeft: SPACING.md,
    fontWeight: '500',
  },
  modalCancel: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
    marginTop: SPACING.sm,
  },
  modalCancelText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(216, 40, 135, 0.1)',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 12,
    marginTop: SPACING.xl,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  logoutText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.error,
    marginLeft: SPACING.sm,
  },
  settingsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    marginTop: SPACING.xl,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  settingsText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
    marginLeft: SPACING.sm,
  },
  // Badge Modal styles
  badgeModalContent: {
    backgroundColor: '#202020',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
    maxHeight: '85%',
  },
  badgeModalHeader: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: '#404040',
  },
  badgeModalIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 152, 0, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  badgeModalTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xl,
    color: COLORS.white,
    textAlign: 'center',
  },
  badgeModalDesc: {
    fontSize: FONTS.sizes.md,
    color: '#a0a0a0',
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  badgeQuestSection: {
    marginBottom: SPACING.lg,
  },
  badgeSectionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    marginBottom: SPACING.sm,
    textTransform: 'uppercase',
  },
  badgeQuestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    padding: SPACING.md,
  },
  badgeQuestName: {
    fontSize: FONTS.sizes.md,
    color: COLORS.white,
    marginLeft: SPACING.sm,
    flex: 1,
  },
  badgeRewardSection: {
    marginBottom: SPACING.lg,
  },
  badgeRewardsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  badgeRewardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    padding: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  badgeRewardValue: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.primary,
    marginLeft: SPACING.sm,
  },
  badgeSkillsSection: {
    marginBottom: SPACING.lg,
  },
  badgeSkillItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    padding: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  badgeSkillName: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
    marginLeft: SPACING.sm,
    flex: 1,
  },
  badgeSkillLevel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.green,
    fontWeight: 'bold',
  },
  badgeTipSection: {
    flexDirection: 'row',
    backgroundColor: 'rgba(254, 235, 23, 0.1)',
    borderRadius: 10,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  badgeTipText: {
    fontSize: FONTS.sizes.sm,
    color: '#c0c0c0',
    marginLeft: SPACING.sm,
    flex: 1,
    fontStyle: 'italic',
  },
  badgeObtainedDate: {
    fontSize: FONTS.sizes.sm,
    color: '#808080',
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  badgeModalClose: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  badgeModalCloseText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
  },
  // PDF Modal styles
  pdfModalContainer: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  pdfModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: '#202020',
    borderBottomWidth: 1,
    borderBottomColor: '#404040',
  },
  pdfHeaderButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#303030',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pdfModalTitle: {
    flex: 1,
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.white,
    textAlign: 'center',
    marginHorizontal: SPACING.sm,
  },
  pdfWebViewContainer: {
    flex: 1,
    position: 'relative',
  },
  pdfWebView: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  pdfLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  pdfLoadingText: {
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
    color: '#a0a0a0',
  },
  pdfModalFooter: {
    padding: SPACING.md,
    backgroundColor: '#202020',
    borderTopWidth: 1,
    borderTopColor: '#404040',
  },
  pdfShareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 12,
  },
  pdfShareButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
    marginLeft: SPACING.sm,
  },
  // Career Section Styles
  careerSection: {
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 16,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 214, 0, 0.3)',
  },
  careerHeader: {
    marginBottom: SPACING.sm,
  },
  careerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  careerTitleText: {
    marginLeft: SPACING.sm,
  },
  careerTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.primary,
  },
  careerSubtitle: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
  },
  careerSkills: {
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  careerSkillsLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  careerSkillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  careerSkillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  careerSkillText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: FONTS.sizes.xs,
    color: COLORS.text,
  },
  careerObjectives: {
    marginTop: SPACING.sm,
  },
  careerObjectivesLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  careerObjectiveItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: SPACING.xs,
  },
  careerObjectiveText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
  },
  promotionSection: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  promotionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  promotionBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  promotionBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  promotionBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  promotionScoreText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
    minWidth: 50,
    textAlign: 'right',
  },
  promotionConditions: {
    marginTop: SPACING.sm,
  },
  conditionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: SPACING.xs,
  },
  conditionText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
  },
  conditionMet: {
    color: COLORS.success,
  },
  promotionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 12,
    marginTop: SPACING.md,
    gap: SPACING.xs,
  },
  promotionButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
  },
});
