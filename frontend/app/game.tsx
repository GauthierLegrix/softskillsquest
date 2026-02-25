import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Modal,
  ScrollView,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../src/store/gameStore';
import { TopDownAvatar } from '../src/components/TopDownAvatar';
import { Joystick } from '../src/components/Joystick';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';
import { NPC } from '../src/types/game';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const MAP_WIDTH = SCREEN_WIDTH * 0.95;
const MAP_HEIGHT = SCREEN_HEIGHT * 0.55;

// Office layout with rooms and furniture
const ROOMS = [
  { id: 'open_space', name: 'Open Space', x: 0.02, y: 0.35, width: 0.55, height: 0.4, color: '#1A1A1A' },
  { id: 'meeting_small', name: 'Salle de réunion', x: 0.6, y: 0.02, width: 0.38, height: 0.28, color: '#151515' },
  { id: 'meeting_large', name: 'Conférence', x: 0.6, y: 0.35, width: 0.38, height: 0.35, color: '#151515' },
  { id: 'manager_office', name: 'Bureau Manager', x: 0.02, y: 0.02, width: 0.27, height: 0.25, color: '#181818' },
  { id: 'hr_office', name: 'Bureau RH', x: 0.32, y: 0.02, width: 0.25, height: 0.25, color: '#181818' },
  { id: 'lounge', name: 'Salle détente', x: 0.02, y: 0.8, width: 0.3, height: 0.18, color: '#121212' },
  { id: 'cafeteria', name: 'Cafétéria', x: 0.35, y: 0.8, width: 0.25, height: 0.18, color: '#121212' },
  { id: 'corridor', name: 'Couloir', x: 0.02, y: 0.28, width: 0.95, height: 0.05, color: '#252525' },
];

// Furniture positions
const FURNITURE = [
  // Open space desks
  { type: 'desk', x: 0.08, y: 0.42, w: 0.12, h: 0.08 },
  { type: 'desk', x: 0.23, y: 0.42, w: 0.12, h: 0.08 },
  { type: 'desk', x: 0.38, y: 0.42, w: 0.12, h: 0.08 },
  { type: 'desk', x: 0.08, y: 0.55, w: 0.12, h: 0.08 },
  { type: 'desk', x: 0.23, y: 0.55, w: 0.12, h: 0.08 },
  { type: 'desk', x: 0.38, y: 0.55, w: 0.12, h: 0.08 },
  { type: 'desk', x: 0.08, y: 0.68, w: 0.12, h: 0.08 },
  { type: 'desk', x: 0.23, y: 0.68, w: 0.12, h: 0.08 },
  // Meeting room table
  { type: 'table', x: 0.68, y: 0.08, w: 0.22, h: 0.15 },
  // Conference table
  { type: 'table', x: 0.65, y: 0.42, w: 0.28, h: 0.2 },
  // Manager desk
  { type: 'desk', x: 0.08, y: 0.08, w: 0.14, h: 0.1 },
  // HR desk
  { type: 'desk', x: 0.38, y: 0.08, w: 0.14, h: 0.1 },
  // Lounge sofa
  { type: 'sofa', x: 0.06, y: 0.85, w: 0.12, h: 0.08 },
  { type: 'sofa', x: 0.2, y: 0.85, w: 0.08, h: 0.08 },
  // Cafeteria tables
  { type: 'table', x: 0.4, y: 0.85, w: 0.08, h: 0.06 },
  { type: 'table', x: 0.52, y: 0.85, w: 0.06, h: 0.06 },
  // Plants
  { type: 'plant', x: 0.55, y: 0.38 },
  { type: 'plant', x: 0.02, y: 0.77 },
  { type: 'plant', x: 0.58, y: 0.72 },
];

// NPC positions on the map
const NPC_POSITIONS: Record<string, { x: number; y: number; room: string }> = {
  'NPC_MARC_SENIOR': { x: 0.15, y: 0.5, room: 'open_space' },
  'NPC_SARAH_MANAGER': { x: 0.15, y: 0.14, room: 'manager_office' },
  'NPC_JULIEN_JUNIOR': { x: 0.3, y: 0.62, room: 'open_space' },
  'NPC_AMINA_RH': { x: 0.45, y: 0.14, room: 'hr_office' },
  'NPC_THOMAS_CEO': { x: 0.75, y: 0.5, room: 'meeting_large' },
  'NPC_CLARA_COMM': { x: 0.8, y: 0.15, room: 'meeting_small' },
  'NPC_HUGO_IT': { x: 0.45, y: 0.5, room: 'open_space' },
  'NPC_LEA_COMMERCIAL': { x: 0.3, y: 0.5, room: 'open_space' },
  'NPC_ANTOINE_FINANCE': { x: 0.45, y: 0.68, room: 'open_space' },
  'NPC_SOFIA_CONSULTANT': { x: 0.75, y: 0.12, room: 'meeting_small' },
  'NPC_LUCAS_DISCRET': { x: 0.45, y: 0.88, room: 'cafeteria' },
  'NPC_EMMA_BIENETRE': { x: 0.15, y: 0.88, room: 'lounge' },
};

export default function GameScreen() {
  const router = useRouter();
  const { player, npcs, loadNPCs, loadPlayer } = useGameStore();
  
  // Player position state
  const [playerPos, setPlayerPos] = useState({ x: 0.3, y: 0.3 });
  const [playerDirection, setPlayerDirection] = useState(180);
  const [isMoving, setIsMoving] = useState(false);
  
  // NPC interaction state
  const [selectedNPC, setSelectedNPC] = useState<NPC | null>(null);
  const [showNPCModal, setShowNPCModal] = useState(false);
  
  // Animation
  const playerAnim = useRef(new Animated.ValueXY({ x: playerPos.x * MAP_WIDTH, y: playerPos.y * MAP_HEIGHT })).current;

  useEffect(() => {
    loadNPCs();
    loadPlayer();
  }, []);

  // Calculate direction from joystick input
  const calculateDirection = (x: number, y: number): number => {
    const angle = Math.atan2(y, x) * (180 / Math.PI);
    return (angle + 90 + 360) % 360;
  };

  // Handle joystick movement
  const handleMove = useCallback((x: number, y: number) => {
    const speed = 0.015;
    setIsMoving(true);
    
    // Calculate new position
    const newX = Math.max(0.05, Math.min(0.92, playerPos.x + x * speed));
    const newY = Math.max(0.05, Math.min(0.92, playerPos.y + y * speed));
    
    // Update direction
    if (Math.abs(x) > 0.1 || Math.abs(y) > 0.1) {
      setPlayerDirection(calculateDirection(x, y));
    }
    
    setPlayerPos({ x: newX, y: newY });
    
    // Animate movement
    Animated.timing(playerAnim, {
      toValue: { x: newX * MAP_WIDTH, y: newY * MAP_HEIGHT },
      duration: 50,
      useNativeDriver: false,
    }).start();
    
    // Check for NPC proximity
    checkNPCProximity(newX, newY);
  }, [playerPos, playerAnim]);

  const handleRelease = () => {
    setIsMoving(false);
  };

  // Check if player is near an NPC
  const checkNPCProximity = (px: number, py: number) => {
    const proximityThreshold = 0.08;
    
    for (const [npcId, pos] of Object.entries(NPC_POSITIONS)) {
      const distance = Math.sqrt(Math.pow(px - pos.x, 2) + Math.pow(py - pos.y, 2));
      if (distance < proximityThreshold) {
        const npc = npcs.find(n => n.npc_id === npcId);
        if (npc && !showNPCModal) {
          setSelectedNPC(npc);
        }
        return;
      }
    }
    setSelectedNPC(null);
  };

  // Handle NPC interaction
  const handleInteractNPC = () => {
    if (selectedNPC) {
      setShowNPCModal(true);
    }
  };

  // Get NPC color
  const getNPCColor = (npcId: string): string => {
    const npc = npcs.find(n => n.npc_id === npcId);
    return npc?.avatar_color || '#666';
  };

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

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>NOVA Corp</Text>
          <Text style={styles.headerSubtitle}>Étage 1 - Jour {player?.current_day || 1}</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/profile')}>
          <Ionicons name="person-circle" size={28} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Map Container */}
      <View style={styles.mapContainer}>
        <View style={[styles.map, { width: MAP_WIDTH, height: MAP_HEIGHT }]}>
          {/* Rooms */}
          {ROOMS.map((room) => (
            <View
              key={room.id}
              style={[
                styles.room,
                {
                  left: room.x * MAP_WIDTH,
                  top: room.y * MAP_HEIGHT,
                  width: room.width * MAP_WIDTH,
                  height: room.height * MAP_HEIGHT,
                  backgroundColor: room.color,
                },
              ]}
            >
              <Text style={styles.roomLabel}>{room.name}</Text>
            </View>
          ))}

          {/* Furniture */}
          {FURNITURE.map((item, index) => {
            if (item.type === 'desk') {
              return (
                <View
                  key={`f-${index}`}
                  style={[
                    styles.desk,
                    {
                      left: item.x * MAP_WIDTH,
                      top: item.y * MAP_HEIGHT,
                      width: (item.w || 0.1) * MAP_WIDTH,
                      height: (item.h || 0.06) * MAP_HEIGHT,
                    },
                  ]}
                />
              );
            }
            if (item.type === 'table') {
              return (
                <View
                  key={`f-${index}`}
                  style={[
                    styles.table,
                    {
                      left: item.x * MAP_WIDTH,
                      top: item.y * MAP_HEIGHT,
                      width: (item.w || 0.15) * MAP_WIDTH,
                      height: (item.h || 0.1) * MAP_HEIGHT,
                    },
                  ]}
                />
              );
            }
            if (item.type === 'sofa') {
              return (
                <View
                  key={`f-${index}`}
                  style={[
                    styles.sofa,
                    {
                      left: item.x * MAP_WIDTH,
                      top: item.y * MAP_HEIGHT,
                      width: (item.w || 0.1) * MAP_WIDTH,
                      height: (item.h || 0.06) * MAP_HEIGHT,
                    },
                  ]}
                />
              );
            }
            if (item.type === 'plant') {
              return (
                <View
                  key={`f-${index}`}
                  style={[
                    styles.plant,
                    {
                      left: item.x * MAP_WIDTH,
                      top: item.y * MAP_HEIGHT,
                    },
                  ]}
                />
              );
            }
            return null;
          })}

          {/* NPCs */}
          {Object.entries(NPC_POSITIONS).map(([npcId, pos]) => (
            <View
              key={npcId}
              style={[
                styles.npcContainer,
                {
                  left: pos.x * MAP_WIDTH - 15,
                  top: pos.y * MAP_HEIGHT - 15,
                },
              ]}
            >
              <TopDownAvatar
                color={getNPCColor(npcId)}
                size={30}
                direction={0}
              />
            </View>
          ))}

          {/* Player */}
          <Animated.View
            style={[
              styles.playerContainer,
              {
                left: Animated.subtract(playerAnim.x, 20),
                top: Animated.subtract(playerAnim.y, 20),
              },
            ]}
          >
            <TopDownAvatar
              color={COLORS.primary}
              size={40}
              isPlayer
              direction={playerDirection}
              isMoving={isMoving}
            />
          </Animated.View>

          {/* Quest marker for meeting room */}
          <View style={styles.questMarker}>
            <Ionicons name="flag" size={20} color={COLORS.warning} />
          </View>
        </View>
      </View>

      {/* Controls */}
      <View style={styles.controlsContainer}>
        {/* Info panel */}
        <View style={styles.infoPanel}>
          {selectedNPC ? (
            <View style={styles.npcInfo}>
              <TopDownAvatar color={selectedNPC.avatar_color} size={40} />
              <View style={styles.npcInfoText}>
                <Text style={styles.npcName}>{selectedNPC.name}</Text>
                <Text style={styles.npcRole}>{selectedNPC.role}</Text>
              </View>
              <TouchableOpacity style={styles.talkButton} onPress={handleInteractNPC}>
                <Ionicons name="chatbubble" size={20} color={COLORS.background} />
                <Text style={styles.talkButtonText}>Parler</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.infoText}>Déplace-toi vers un personnage pour interagir</Text>
          )}
        </View>

        {/* Joystick */}
        <View style={styles.joystickContainer}>
          <Joystick
            size={120}
            onMove={handleMove}
            onRelease={handleRelease}
          />
        </View>

        {/* Action buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push('/quest')}
          >
            <Ionicons name="flag" size={24} color={COLORS.background} />
          </TouchableOpacity>
        </View>
      </View>

      {/* NPC Interaction Modal */}
      <Modal
        visible={showNPCModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowNPCModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedNPC && (
              <>
                <View style={styles.modalHeader}>
                  <TopDownAvatar color={selectedNPC.avatar_color} size={60} />
                  <View style={styles.modalHeaderInfo}>
                    <Text style={styles.modalNPCName}>{selectedNPC.name}</Text>
                    <Text style={styles.modalNPCRole}>{selectedNPC.role}</Text>
                    {(() => {
                      const rel = getRelationship(selectedNPC.npc_id);
                      if (rel) {
                        return (
                          <View style={styles.relationBadge}>
                            <Text style={styles.relationText}>
                              {getRelationLabel(rel.relationship_score)} ({rel.relationship_score > 0 ? '+' : ''}{rel.relationship_score})
                            </Text>
                          </View>
                        );
                      }
                      return null;
                    })()}
                  </View>
                </View>

                <View style={styles.modalBody}>
                  <Text style={styles.modalSectionTitle}>Personnalité</Text>
                  <View style={styles.tagContainer}>
                    {selectedNPC.personality_tags.map((tag) => (
                      <View key={tag} style={styles.tag}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>

                  <Text style={styles.modalSectionTitle}>Points forts</Text>
                  <View style={styles.tagContainer}>
                    {selectedNPC.dominant_skills.map((skill) => (
                      <View key={skill} style={[styles.tag, styles.skillTag]}>
                        <Text style={styles.skillTagText}>{skill}</Text>
                      </View>
                    ))}
                  </View>

                  <Text style={styles.dialogueText}>
                    "{selectedNPC.name.split(' ')[0]} vous regarde avec attention..."
                  </Text>
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.modalActionButton}
                    onPress={() => {
                      setShowNPCModal(false);
                      router.push('/quest');
                    }}
                  >
                    <Ionicons name="flag" size={20} color={COLORS.background} />
                    <Text style={styles.modalActionText}>Voir les quêtes</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalActionButton, styles.closeButton]}
                    onPress={() => setShowNPCModal(false)}
                  >
                    <Text style={styles.closeButtonText}>Fermer</Text>
                  </TouchableOpacity>
                </View>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  headerSubtitle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
  },
  mapContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  map: {
    backgroundColor: '#0D0D0D',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: COLORS.primary,
    position: 'relative',
    overflow: 'hidden',
  },
  room: {
    position: 'absolute',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#333',
    padding: 4,
  },
  roomLabel: {
    fontSize: 8,
    color: COLORS.textSecondary,
    opacity: 0.7,
  },
  desk: {
    position: 'absolute',
    backgroundColor: '#5D4E37',
    borderRadius: 2,
    borderWidth: 1,
    borderColor: '#4A3F2D',
  },
  table: {
    position: 'absolute',
    backgroundColor: '#6B5B45',
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#5A4A35',
  },
  sofa: {
    position: 'absolute',
    backgroundColor: '#4A5568',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#3A4558',
  },
  plant: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#228B22',
    borderWidth: 2,
    borderColor: '#1A6B1A',
  },
  npcContainer: {
    position: 'absolute',
  },
  playerContainer: {
    position: 'absolute',
    zIndex: 100,
  },
  questMarker: {
    position: 'absolute',
    left: '70%',
    top: '12%',
    backgroundColor: 'rgba(255, 152, 0, 0.3)',
    borderRadius: 15,
    padding: 5,
    borderWidth: 2,
    borderColor: COLORS.warning,
  },
  controlsContainer: {
    flex: 1,
    padding: SPACING.md,
  },
  infoPanel: {
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    minHeight: 70,
    justifyContent: 'center',
  },
  npcInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  npcInfoText: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  npcName: {
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  npcRole: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  talkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 8,
  },
  talkButtonText: {
    color: COLORS.background,
    fontWeight: 'bold',
    marginLeft: SPACING.xs,
  },
  infoText: {
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontSize: FONTS.sizes.sm,
  },
  joystickContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  actionButtons: {
    position: 'absolute',
    right: SPACING.lg,
    bottom: SPACING.xl,
  },
  actionButton: {
    backgroundColor: COLORS.warning,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.warning,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.backgroundCard,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.lg,
    borderTopWidth: 3,
    borderColor: COLORS.primary,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  modalHeaderInfo: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  modalNPCName: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  modalNPCRole: {
    fontSize: FONTS.sizes.md,
    color: COLORS.primary,
  },
  relationBadge: {
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: SPACING.xs,
    alignSelf: 'flex-start',
  },
  relationText: {
    color: COLORS.primary,
    fontSize: FONTS.sizes.sm,
    fontWeight: 'bold',
  },
  modalBody: {
    marginBottom: SPACING.lg,
  },
  modalSectionTitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
    marginTop: SPACING.md,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  tag: {
    backgroundColor: 'rgba(255, 215, 0, 0.15)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  tagText: {
    color: COLORS.primary,
    fontSize: FONTS.sizes.sm,
  },
  skillTag: {
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    borderColor: COLORS.success,
  },
  skillTagText: {
    color: COLORS.success,
    fontSize: FONTS.sizes.sm,
  },
  dialogueText: {
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: SPACING.lg,
    fontSize: FONTS.sizes.md,
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  modalActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 12,
  },
  modalActionText: {
    color: COLORS.background,
    fontWeight: 'bold',
    marginLeft: SPACING.sm,
  },
  closeButton: {
    backgroundColor: COLORS.backgroundLight,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
  },
  closeButtonText: {
    color: COLORS.textSecondary,
    fontWeight: 'bold',
  },
});
