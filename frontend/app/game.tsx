import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../src/store/gameStore';
import { PixelAvatar } from '../src/components/PixelAvatar';

// Office map rooms
const ROOMS = [
  { id: 'open_space', name: 'Open Space', icon: 'desktop', color: '#4CAF50', available: true },
  { id: 'meeting_small', name: 'Salle de réunion', icon: 'people', color: '#2196F3', available: true },
  { id: 'meeting_large', name: 'Salle de conférence', icon: 'easel', color: '#9C27B0', available: true },
  { id: 'manager_office', name: 'Bureau Manager', icon: 'briefcase', color: '#FF9800', available: true },
  { id: 'ceo_office', name: 'Bureau CEO', icon: 'star', color: '#FFD700', available: false },
  { id: 'hr_office', name: 'Bureau RH', icon: 'document-text', color: '#E91E63', available: true },
  { id: 'lounge', name: 'Salle détente', icon: 'cafe', color: '#00BCD4', available: true },
  { id: 'cafeteria', name: 'Cafétéria', icon: 'restaurant', color: '#8BC34A', available: true },
  { id: 'it_corner', name: 'Coin IT', icon: 'hardware-chip', color: '#607D8B', available: true },
];

export default function GameScreen() {
  const router = useRouter();
  const { npcs, player } = useGameStore();

  const getNPCsInRoom = (roomId: string) => {
    const roomToLocation: Record<string, string[]> = {
      open_space: ['Open space', 'Open space / Salle réunion', 'Open space / téléphone'],
      meeting_small: ['Salle réunion'],
      meeting_large: ['Salle conférence'],
      manager_office: ['Bureau manager'],
      ceo_office: ['Bureau CEO'],
      hr_office: ['Bureau RH'],
      lounge: ['Salle détente'],
      cafeteria: ['Cafétéria'],
      it_corner: ['Coin imprimante / IT desk'],
    };

    const locations = roomToLocation[roomId] || [];
    return npcs.filter(npc => 
      locations.some(loc => npc.location.includes(loc))
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>NOVA Corp</Text>
          <Text style={styles.headerSubtitle}>Étage 1 - Jour {player?.current_day || 1}</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/profile')}>
          <Ionicons name="person-circle" size={28} color="#4CAF50" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Map legend */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#4CAF50' }]} />
            <Text style={styles.legendText}>Accessible</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#666' }]} />
            <Text style={styles.legendText}>Verrouillé</Text>
          </View>
        </View>

        {/* Office Map */}
        <View style={styles.mapContainer}>
          <Text style={styles.mapTitle}>Plan des bureaux</Text>
          
          <View style={styles.roomsGrid}>
            {ROOMS.map((room) => {
              const roomNPCs = getNPCsInRoom(room.id);
              
              return (
                <TouchableOpacity
                  key={room.id}
                  style={[
                    styles.roomCard,
                    !room.available && styles.roomCardLocked,
                  ]}
                  disabled={!room.available}
                  onPress={() => {
                    // Future: Navigate to room view
                  }}
                >
                  <View style={[
                    styles.roomIcon,
                    { backgroundColor: room.available ? `${room.color}20` : '#33333320' }
                  ]}>
                    <Ionicons 
                      name={room.icon as any} 
                      size={24} 
                      color={room.available ? room.color : '#666'} 
                    />
                    {!room.available && (
                      <View style={styles.lockBadge}>
                        <Ionicons name="lock-closed" size={12} color="#FFD700" />
                      </View>
                    )}
                  </View>
                  <Text style={[
                    styles.roomName,
                    !room.available && styles.roomNameLocked
                  ]}>
                    {room.name}
                  </Text>
                  
                  {/* NPCs in room */}
                  {roomNPCs.length > 0 && room.available && (
                    <View style={styles.roomNPCs}>
                      {roomNPCs.slice(0, 3).map((npc, index) => (
                        <View 
                          key={npc.npc_id} 
                          style={[
                            styles.npcMini,
                            { marginLeft: index > 0 ? -8 : 0 }
                          ]}
                        >
                          <PixelAvatar color={npc.avatar_color} size={24} />
                        </View>
                      ))}
                      {roomNPCs.length > 3 && (
                        <Text style={styles.moreNPCs}>+{roomNPCs.length - 3}</Text>
                      )}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* NPCs Directory */}
        <View style={styles.directoryContainer}>
          <Text style={styles.directoryTitle}>Annuaire des employés</Text>
          
          {npcs.map((npc) => {
            const relationship = player?.relationships.find(r => r.npc_id === npc.npc_id);
            
            return (
              <View key={npc.npc_id} style={styles.npcCard}>
                <PixelAvatar color={npc.avatar_color} size={48} />
                <View style={styles.npcInfo}>
                  <Text style={styles.npcName}>{npc.name}</Text>
                  <Text style={styles.npcRole}>{npc.role}</Text>
                  <View style={styles.npcTags}>
                    {npc.personality_tags.slice(0, 2).map((tag) => (
                      <View key={tag} style={styles.npcTag}>
                        <Text style={styles.npcTagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                {relationship && (
                  <View style={styles.relationIndicator}>
                    <Text style={[
                      styles.relationScore,
                      { color: relationship.relationship_score >= 0 ? '#4CAF50' : '#F44336' }
                    ]}>
                      {relationship.relationship_score >= 0 ? '+' : ''}
                      {relationship.relationship_score}
                    </Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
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
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#888',
  },
  content: {
    padding: 16,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
    gap: 24,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendText: {
    color: '#888',
    fontSize: 12,
  },
  mapContainer: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  mapTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
    textAlign: 'center',
  },
  roomsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  roomCard: {
    width: '31%',
    backgroundColor: '#0a0a1a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  roomCardLocked: {
    opacity: 0.5,
  },
  roomIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  lockBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: '#1a1a2e',
    borderRadius: 10,
    padding: 2,
  },
  roomName: {
    fontSize: 10,
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 6,
  },
  roomNameLocked: {
    color: '#666',
  },
  roomNPCs: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  npcMini: {
    borderWidth: 2,
    borderColor: '#1a1a2e',
    borderRadius: 12,
  },
  moreNPCs: {
    color: '#888',
    fontSize: 10,
    marginLeft: 4,
  },
  directoryContainer: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 16,
  },
  directoryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  npcCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  npcInfo: {
    flex: 1,
    marginLeft: 12,
  },
  npcName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  npcRole: {
    fontSize: 12,
    color: '#888',
  },
  npcTags: {
    flexDirection: 'row',
    marginTop: 4,
    gap: 4,
  },
  npcTag: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  npcTagText: {
    fontSize: 10,
    color: '#4CAF50',
  },
  relationIndicator: {
    paddingHorizontal: 12,
  },
  relationScore: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
