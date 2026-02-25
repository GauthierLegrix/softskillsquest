import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../src/store/gameStore';
import { TopDownAvatar } from '../src/components/TopDownAvatar';
import { StatsBar } from '../src/components/StatsBar';
import { StressMeter } from '../src/components/StressMeter';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';

export default function ProfileScreen() {
  const router = useRouter();
  const { player, npcs, loadPlayer, saveGame } = useGameStore();
  const [activeTab, setActiveTab] = useState<'stats' | 'relations' | 'inventory'>('stats');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadPlayer();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await saveGame();
      alert('Partie sauvegardée !');
    } catch (error) {
      alert('Erreur lors de la sauvegarde');
    } finally {
      setIsSaving(false);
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
        {/* Player Card */}
        <View style={styles.playerCard}>
          <TopDownAvatar color={COLORS.primary} size={80} isPlayer />
          <View style={styles.playerInfo}>
            <Text style={styles.playerName}>{player.avatar_name}</Text>
            <Text style={styles.playerLevel}>Niveau {player.level}</Text>
            <View style={styles.xpContainer}>
              <StatsBar
                label="XP"
                value={player.xp}
                maxValue={player.xp_to_next_level}
                color={COLORS.primary}
              />
            </View>
          </View>
        </View>

        {/* Stress & Reputation */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <StressMeter value={player.stress} />
          </View>
        </View>

        <View style={styles.reputationSection}>
          <Text style={styles.sectionTitle}>Réputation</Text>
          <View style={styles.reputationGrid}>
            <View style={styles.repItem}>
              <Ionicons name="business" size={20} color="#2196F3" />
              <Text style={styles.repLabel}>Interne</Text>
              <Text style={styles.repValue}>{player.reputation.reputation_internal}</Text>
            </View>
            <View style={styles.repItem}>
              <Ionicons name="briefcase" size={20} color="#FF9800" />
              <Text style={styles.repLabel}>Managériale</Text>
              <Text style={styles.repValue}>{player.reputation.credibility_managerial}</Text>
            </View>
            <View style={styles.repItem}>
              <Ionicons name="heart" size={20} color="#E91E63" />
              <Text style={styles.repLabel}>Sociale</Text>
              <Text style={styles.repValue}>{player.reputation.trust_social}</Text>
            </View>
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'stats' && styles.tabActive]}
            onPress={() => setActiveTab('stats')}
          >
            <Ionicons 
              name="stats-chart" 
              size={20} 
              color={activeTab === 'stats' ? '#4CAF50' : '#888'} 
            />
            <Text style={[styles.tabText, activeTab === 'stats' && styles.tabTextActive]}>
              Stats
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'relations' && styles.tabActive]}
            onPress={() => setActiveTab('relations')}
          >
            <Ionicons 
              name="people" 
              size={20} 
              color={activeTab === 'relations' ? '#4CAF50' : '#888'} 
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
              size={20} 
              color={activeTab === 'inventory' ? '#4CAF50' : '#888'} 
            />
            <Text style={[styles.tabText, activeTab === 'inventory' && styles.tabTextActive]}>
              Inventaire
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab Content */}
        {activeTab === 'stats' && (
          <View style={styles.tabContent}>
            {Object.entries(player.stats).map(([stat, value]) => (
              <View key={stat} style={styles.statRow}>
                <View style={[styles.statIcon, { backgroundColor: `${statColors[stat]}20` }]}>
                  <Ionicons 
                    name={statIcons[stat] as any} 
                    size={20} 
                    color={statColors[stat]} 
                  />
                </View>
                <View style={styles.statBarContainer}>
                  <StatsBar
                    label={stat.charAt(0).toUpperCase() + stat.slice(1)}
                    value={value}
                    color={statColors[stat]}
                  />
                </View>
              </View>
            ))}
          </View>
        )}

        {activeTab === 'relations' && (
          <View style={styles.tabContent}>
            {player.relationships.map((rel) => {
              const npc = getNPCById(rel.npc_id);
              if (!npc) return null;
              
              return (
                <View key={rel.npc_id} style={styles.relationCard}>
                  <TopDownAvatar color={npc.avatar_color} size={48} />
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
            {player.inventory.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="cube-outline" size={48} color="#444" />
                <Text style={styles.emptyText}>Inventaire vide</Text>
                <Text style={styles.emptySubtext}>Complète des quêtes pour obtenir des objets</Text>
              </View>
            ) : (
              player.inventory.map((item, index) => (
                <View key={index} style={styles.inventoryItem}>
                  <Ionicons name="document-text" size={24} color="#9C27B0" />
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemDesc}>{item.description}</Text>
                  </View>
                  <Text style={styles.itemQty}>x{item.qty}</Text>
                </View>
              ))
            )}

            {/* Badges */}
            {player.badges.length > 0 && (
              <View style={styles.badgesSection}>
                <Text style={styles.badgesSectionTitle}>Badges</Text>
                {player.badges.map((badge, index) => (
                  <View key={index} style={styles.badgeItem}>
                    <Ionicons name="ribbon" size={24} color="#FF9800" />
                    <View style={styles.badgeInfo}>
                      <Text style={styles.badgeName}>{badge.name}</Text>
                      <Text style={styles.badgeDesc}>{badge.description}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  content: {
    padding: 16,
  },
  playerCard: {
    flexDirection: 'row',
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  playerInfo: {
    flex: 1,
    marginLeft: 16,
  },
  playerName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  playerLevel: {
    fontSize: 14,
    color: '#4CAF50',
    marginBottom: 8,
  },
  xpContainer: {
    marginTop: 4,
  },
  metricsRow: {
    marginBottom: 16,
  },
  metricCard: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 12,
  },
  reputationSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  reputationGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  repItem: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
  },
  repLabel: {
    fontSize: 11,
    color: '#888',
    marginTop: 4,
  },
  repValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 2,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  tabActive: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
  },
  tabText: {
    color: '#888',
    marginLeft: 6,
    fontSize: 13,
  },
  tabTextActive: {
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  tabContent: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  statBarContainer: {
    flex: 1,
  },
  relationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  relationInfo: {
    flex: 1,
    marginLeft: 12,
  },
  relationName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  relationRole: {
    fontSize: 12,
    color: '#888',
  },
  relationScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  relationBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  relationLabel: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  relationScore: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 13,
    color: '#444',
    marginTop: 4,
    textAlign: 'center',
  },
  inventoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12,
  },
  itemName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  itemDesc: {
    fontSize: 12,
    color: '#888',
  },
  itemQty: {
    fontSize: 14,
    color: '#9C27B0',
    fontWeight: 'bold',
  },
  badgesSection: {
    marginTop: 20,
  },
  badgesSectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF9800',
    marginBottom: 12,
  },
  badgeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  badgeInfo: {
    flex: 1,
    marginLeft: 12,
  },
  badgeName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFB74D',
  },
  badgeDesc: {
    fontSize: 12,
    color: '#888',
  },
});
