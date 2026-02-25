import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { StatsBar } from './StatsBar';

interface DebriefModalProps {
  visible: boolean;
  data: any;
  onClose: () => void;
}

export const DebriefModal: React.FC<DebriefModalProps> = ({
  visible,
  data,
  onClose,
}) => {
  if (!data) return null;
  
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Header */}
            <View style={styles.header}>
              <Ionicons name="trophy" size={40} color="#FFD700" />
              <Text style={styles.title}>Quête Terminée !</Text>
            </View>
            
            {/* XP Gain */}
            <View style={styles.xpSection}>
              <Text style={styles.xpText}>+{data.xp_gained} XP</Text>
              {data.level_up && (
                <View style={styles.levelUpBadge}>
                  <Ionicons name="arrow-up" size={16} color="#FFD700" />
                  <Text style={styles.levelUpText}>Niveau {data.level} !</Text>
                </View>
              )}
            </View>
            
            {/* Debrief */}
            {data.debrief && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  <Ionicons name="school" size={18} color="#4CAF50" /> {data.debrief.headline}
                </Text>
                
                {/* Skills touched */}
                <View style={styles.skillsContainer}>
                  {data.debrief.skills_touched?.map((skill: any, index: number) => (
                    <View key={index} style={styles.skillBadge}>
                      <Text style={styles.skillName}>{skill.label}</Text>
                      <Text style={styles.skillLevel}>{skill.level_hint}</Text>
                    </View>
                  ))}
                </View>
                
                {/* Feedback */}
                {data.feedback && (
                  <View style={styles.feedbackBox}>
                    <Ionicons name="chatbubble" size={16} color="#64B5F6" />
                    <Text style={styles.feedbackText}>{data.feedback}</Text>
                  </View>
                )}
                
                {/* Tip */}
                {data.debrief.next_tip && (
                  <View style={styles.tipBox}>
                    <Ionicons name="bulb" size={16} color="#FFD700" />
                    <Text style={styles.tipText}>{data.debrief.next_tip}</Text>
                  </View>
                )}
              </View>
            )}
            
            {/* Items received */}
            {data.items_received?.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  <Ionicons name="cube" size={18} color="#9C27B0" /> Objets reçus
                </Text>
                {data.items_received.map((item: any, index: number) => (
                  <View key={index} style={styles.itemRow}>
                    <Ionicons name="document-text" size={20} color="#9C27B0" />
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.itemDesc}>{item.description}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
            
            {/* Badges received */}
            {data.badges_received?.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  <Ionicons name="medal" size={18} color="#FF9800" /> Badges obtenus
                </Text>
                {data.badges_received.map((badge: any, index: number) => (
                  <View key={index} style={styles.badgeRow}>
                    <Ionicons name="ribbon" size={24} color="#FF9800" />
                    <View style={styles.badgeInfo}>
                      <Text style={styles.badgeName}>{badge.name}</Text>
                      <Text style={styles.badgeDesc}>{badge.description}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
          
          {/* Close button */}
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Continuer</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 20,
    maxHeight: '90%',
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 10,
  },
  xpSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  xpText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  levelUpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 8,
  },
  levelUpText: {
    color: '#FFD700',
    fontWeight: 'bold',
    marginLeft: 4,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skillBadge: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  skillName: {
    color: '#4CAF50',
    fontWeight: 'bold',
    fontSize: 12,
  },
  skillLevel: {
    color: '#81C784',
    fontSize: 10,
  },
  feedbackBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(100, 181, 246, 0.1)',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#64B5F6',
  },
  feedbackText: {
    color: '#FFFFFF',
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
  tipBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#FFD700',
  },
  tipText: {
    color: '#FFD700',
    fontSize: 13,
    marginLeft: 8,
    flex: 1,
    fontStyle: 'italic',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(156, 39, 176, 0.1)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  itemInfo: {
    marginLeft: 12,
    flex: 1,
  },
  itemName: {
    color: '#CE93D8',
    fontWeight: 'bold',
    fontSize: 14,
  },
  itemDesc: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 152, 0, 0.1)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  badgeInfo: {
    marginLeft: 12,
    flex: 1,
  },
  badgeName: {
    color: '#FFB74D',
    fontWeight: 'bold',
    fontSize: 14,
  },
  badgeDesc: {
    color: '#888',
    fontSize: 12,
    marginTop: 2,
  },
  closeButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
