import React, { useState, useRef, useEffect, useCallback } from 'react';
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
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../src/store/gameStore';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';
import { NPC } from '../src/types/game';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const MAP_WIDTH = SCREEN_WIDTH; // Full width
const MAP_HEIGHT = SCREEN_HEIGHT * 0.75; // 75% of screen height for better view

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

// NPC positions on the map (relative 0-1)
const NPC_POSITIONS: Record<string, { x: number; y: number; room: string }> = {
  'NPC_THOMAS_CEO': { x: 0.82, y: 0.08, room: 'Bureau CEO' },
  'NPC_SARAH_MANAGER': { x: 0.82, y: 0.28, room: 'Bureau Manager' },
  'NPC_MARC_SENIOR': { x: 0.25, y: 0.55, room: 'Open Space' },
  'NPC_AMINA_RH': { x: 0.82, y: 0.48, room: 'Bureau RH' },
  'NPC_JULIEN_JUNIOR': { x: 0.45, y: 0.60, room: 'Open Space' },
  'NPC_CLARA_COMM': { x: 0.15, y: 0.12, room: 'Salle de réunion' },
  'NPC_HUGO_IT': { x: 0.55, y: 0.50, room: 'Open Space' },
  'NPC_LEA_COMMERCIAL': { x: 0.35, y: 0.50, room: 'Open Space' },
  'NPC_ANTOINE_FINANCE': { x: 0.65, y: 0.55, room: 'Open Space' },
  'NPC_SOFIA_CONSULTANT': { x: 0.30, y: 0.12, room: 'Salle de réunion' },
  'NPC_LUCAS_DISCRET': { x: 0.20, y: 0.85, room: 'Cafétéria' },
  'NPC_EMMA_BIENETRE': { x: 0.55, y: 0.85, room: 'Salle détente' },
};

// Quest markers on the map
const QUEST_MARKERS = [
  { id: 'Q001', x: 0.22, y: 0.10, label: 'Quête 1' },
  { id: 'Q002', x: 0.82, y: 0.28, label: 'Quête 2' },
  { id: 'Q003', x: 0.40, y: 0.55, label: 'Quête 3' },
];

export default function GameScreen() {
  const router = useRouter();
  const { player, npcs, loadNPCs, loadPlayer } = useGameStore();
  
  // Player position state (0-1 range)
  const [playerPos, setPlayerPos] = useState({ x: 0.50, y: 0.70 });
  const playerPosRef = useRef({ x: 0.50, y: 0.70 });
  const [isMoving, setIsMoving] = useState(false);
  
  // NPC interaction state
  const [selectedNPC, setSelectedNPC] = useState<NPC | null>(null);
  const [showNPCModal, setShowNPCModal] = useState(false);
  const [nearbyNPC, setNearbyNPC] = useState<NPC | null>(null);
  
  // Joystick state
  const joystickPos = useRef(new Animated.ValueXY()).current;
  const moveInterval = useRef<NodeJS.Timeout | null>(null);
  const moveDirection = useRef({ x: 0, y: 0 });

  useEffect(() => {
    loadNPCs();
    loadPlayer();
  }, []);

  // Check for nearby NPCs
  const checkNearbyNPCs = useCallback((px: number, py: number) => {
    const proximityThreshold = 0.08;
    
    for (const [npcId, pos] of Object.entries(NPC_POSITIONS)) {
      const distance = Math.sqrt(Math.pow(px - pos.x, 2) + Math.pow(py - pos.y, 2));
      if (distance < proximityThreshold) {
        const npc = npcs.find(n => n.npc_id === npcId);
        if (npc) {
          setNearbyNPC(npc);
          return;
        }
      }
    }
    setNearbyNPC(null);
  }, [npcs]);

  // Movement function
  const movePlayer = useCallback(() => {
    const speed = 0.012;
    const { x: dx, y: dy } = moveDirection.current;
    
    if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) return;
    
    const newX = Math.max(0.05, Math.min(0.95, playerPosRef.current.x + dx * speed));
    const newY = Math.max(0.05, Math.min(0.95, playerPosRef.current.y + dy * speed));
    
    playerPosRef.current = { x: newX, y: newY };
    setPlayerPos({ x: newX, y: newY });
    checkNearbyNPCs(newX, newY);
  }, [checkNearbyNPCs]);

  // Joystick pan responder
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        setIsMoving(true);
        // Start movement loop
        if (!moveInterval.current) {
          moveInterval.current = setInterval(movePlayer, 16);
        }
      },
      onPanResponderMove: (_, gesture) => {
        const maxDistance = 50;
        const distance = Math.sqrt(gesture.dx ** 2 + gesture.dy ** 2);
        
        let newX = gesture.dx;
        let newY = gesture.dy;
        
        if (distance > maxDistance) {
          const angle = Math.atan2(gesture.dy, gesture.dx);
          newX = Math.cos(angle) * maxDistance;
          newY = Math.sin(angle) * maxDistance;
        }
        
        joystickPos.setValue({ x: newX, y: newY });
        moveDirection.current = { x: newX / maxDistance, y: newY / maxDistance };
      },
      onPanResponderRelease: () => {
        setIsMoving(false);
        moveDirection.current = { x: 0, y: 0 };
        
        // Stop movement loop
        if (moveInterval.current) {
          clearInterval(moveInterval.current);
          moveInterval.current = null;
        }
        
        Animated.spring(joystickPos, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
          friction: 5,
        }).start();
      },
    })
  ).current;

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (moveInterval.current) {
        clearInterval(moveInterval.current);
      }
    };
  }, []);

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

  const handleInteractNPC = () => {
    if (nearbyNPC) {
      setSelectedNPC(nearbyNPC);
      setShowNPCModal(true);
    }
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
          <Text style={styles.headerSubtitle}>Jour {player?.current_day || 1}</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/profile')}>
          <Ionicons name="person-circle" size={28} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Map Container with office background */}
      <View style={styles.mapContainer}>
        <ImageBackground
          source={require('../assets/images/office_map.png')}
          style={[styles.map, { width: MAP_WIDTH, height: MAP_HEIGHT }]}
          imageStyle={styles.mapImage}
          resizeMode="contain"
        >
          {/* Quest markers */}
          {QUEST_MARKERS.map((quest) => (
            <TouchableOpacity
              key={quest.id}
              style={[
                styles.questMarker,
                {
                  left: quest.x * MAP_WIDTH - 15,
                  top: quest.y * MAP_HEIGHT - 15,
                },
              ]}
              onPress={() => router.push('/quest')}
            >
              <Ionicons name="flag" size={20} color={COLORS.warning} />
            </TouchableOpacity>
          ))}

          {/* NPCs */}
          {Object.entries(NPC_POSITIONS).map(([npcId, pos]) => {
            const sprite = NPC_SPRITES[npcId];
            const isNear = nearbyNPC?.npc_id === npcId;
            
            return (
              <TouchableOpacity
                key={npcId}
                style={[
                  styles.npcContainer,
                  {
                    left: pos.x * MAP_WIDTH - 20,
                    top: pos.y * MAP_HEIGHT - 20,
                  },
                  isNear && styles.npcHighlight,
                ]}
                onPress={() => {
                  const npc = npcs.find(n => n.npc_id === npcId);
                  if (npc) {
                    setSelectedNPC(npc);
                    setShowNPCModal(true);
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

          {/* Player marker */}
          <View
            style={[
              styles.playerMarker,
              {
                left: playerPos.x * MAP_WIDTH - 12,
                top: playerPos.y * MAP_HEIGHT - 12,
              },
            ]}
          >
            <View style={styles.playerInner}>
              <Ionicons name="person" size={16} color={COLORS.background} />
            </View>
            {isMoving && <View style={styles.playerPulse} />}
          </View>
        </ImageBackground>
      </View>

      {/* Controls area */}
      <View style={styles.controlsArea}>
        {/* Info panel */}
        <View style={styles.infoPanel}>
          {nearbyNPC ? (
            <View style={styles.npcInfo}>
              <Image
                source={NPC_SPRITES[nearbyNPC.npc_id]}
                style={styles.infoNpcSprite}
                resizeMode="contain"
              />
              <View style={styles.npcInfoText}>
                <Text style={styles.npcName}>{nearbyNPC.name}</Text>
                <Text style={styles.npcRole}>{nearbyNPC.role}</Text>
              </View>
              <TouchableOpacity style={styles.talkButton} onPress={handleInteractNPC}>
                <Ionicons name="chatbubble" size={18} color={COLORS.background} />
                <Text style={styles.talkButtonText}>Parler</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.infoText}>Déplace-toi vers un personnage pour interagir</Text>
          )}
        </View>

        {/* Joystick and action buttons row */}
        <View style={styles.controlsRow}>
          {/* Joystick */}
          <View style={styles.joystickOuter}>
            <Animated.View
              {...panResponder.panHandlers}
              style={[
                styles.joystickKnob,
                {
                  transform: joystickPos.getTranslateTransform(),
                },
              ]}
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
            <TouchableOpacity
              style={[styles.actionButton, styles.profileButton]}
              onPress={() => router.push('/profile')}
            >
              <Ionicons name="stats-chart" size={24} color={COLORS.background} />
            </TouchableOpacity>
          </View>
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
                  <Image
                    source={NPC_SPRITES[selectedNPC.npc_id]}
                    style={styles.modalNpcSprite}
                    resizeMode="contain"
                  />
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
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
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
    paddingVertical: SPACING.xs,
  },
  map: {
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  mapImage: {
    borderRadius: 6,
  },
  questMarker: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 152, 0, 0.3)',
    borderRadius: 15,
    padding: 5,
    borderWidth: 2,
    borderColor: COLORS.warning,
    zIndex: 50,
  },
  npcContainer: {
    position: 'absolute',
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 60,
  },
  npcHighlight: {
    borderRadius: 20,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(255, 215, 0, 0.3)',
  },
  npcSprite: {
    width: 36,
    height: 36,
  },
  playerMarker: {
    position: 'absolute',
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  playerInner: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFF',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 8,
  },
  playerPulse: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 215, 0, 0.3)',
    top: -4,
    left: -4,
  },
  controlsArea: {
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
  infoNpcSprite: {
    width: 50,
    height: 50,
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
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flex: 1,
  },
  joystickOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderWidth: 3,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  joystickKnob: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  actionButtons: {
    gap: SPACING.md,
  },
  actionButton: {
    backgroundColor: COLORS.warning,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.warning,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  profileButton: {
    backgroundColor: COLORS.info,
    shadowColor: COLORS.info,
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
  modalNpcSprite: {
    width: 80,
    height: 80,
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
