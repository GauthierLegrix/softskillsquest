import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING } from '../theme/colors';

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
              <View style={styles.trophyIcon}>
                <Ionicons name="trophy" size={50} color="#d4a500" />
              </View>
              <Text style={styles.title}>Quête Terminée !</Text>
            </View>
            
            {/* XP Gain */}
            <View style={styles.xpSection}>
              <Text style={styles.xpText}>+{data.xp_gained} XP</Text>
              {data.level_up && (
                <View style={styles.levelUpBadge}>
                  <Ionicons name="arrow-up" size={16} color={COLORS.success} />
                  <Text style={styles.levelUpText}>Niveau {data.level} !</Text>
                </View>
              )}
            </View>
            
            {/* Debrief */}
            {data.debrief && (
              <View style={styles.section}>
                <View style={styles.headlineRow}>
                  <Ionicons name="school" size={20} color={COLORS.success} />
                  <Text style={styles.sectionTitle}>{data.debrief.headline}</Text>
                </View>
                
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
                    <Ionicons name="chatbubble" size={18} color={COLORS.info} />
                    <Text style={styles.feedbackText}>{data.feedback}</Text>
                  </View>
                )}
                
                {/* Tip */}
                {data.debrief.next_tip && (
                  <View style={styles.tipBox}>
                    <Ionicons name="bulb" size={18} color="#8B6914" />
                    <Text style={styles.tipText}>{data.debrief.next_tip}</Text>
                  </View>
                )}
              </View>
            )}
            
            {/* Items received */}
            {data.items_received?.length > 0 && (
              <View style={styles.section}>
                <View style={styles.headlineRow}>
                  <Ionicons name="cube" size={20} color="#9C27B0" />
                  <Text style={styles.sectionTitle}>Objets reçus</Text>
                </View>
                {data.items_received.map((item: any, index: number) => (
                  <View key={index} style={styles.itemRow}>
                    <Ionicons name="document-text" size={22} color="#7B1FA2" />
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
                <View style={styles.headlineRow}>
                  <Ionicons name="medal" size={20} color="#E65100" />
                  <Text style={styles.sectionTitle}>Badges obtenus</Text>
                </View>
                {data.badges_received.map((badge: any, index: number) => (
                  <View key={index} style={styles.badgeRow}>
                    <Ionicons name="ribbon" size={24} color="#E65100" />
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
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: SPACING.lg,
    maxHeight: '90%',
    borderWidth: 3,
    borderColor: COLORS.primary,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  trophyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(212, 165, 0, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 24,
    color: '#1a5d1a', // Dark green, lisible sur blanc
    marginTop: SPACING.sm,
  },
  xpSection: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  xpText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 40,
    color: COLORS.success,
  },
  levelUpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(38, 169, 79, 0.15)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
    marginTop: SPACING.sm,
  },
  levelUpText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: COLORS.success,
    marginLeft: 4,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  headlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.lg,
    color: '#202020',
    marginLeft: SPACING.sm,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  skillBadge: {
    backgroundColor: 'rgba(38, 169, 79, 0.1)',
    borderRadius: 8,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  skillName: {
    fontFamily: 'Montserrat_600SemiBold',
    color: COLORS.success,
    fontSize: FONTS.sizes.sm,
  },
  skillLevel: {
    color: '#2d8f4e',
    fontSize: FONTS.sizes.xs,
  },
  feedbackBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(16, 139, 204, 0.1)',
    borderRadius: 10,
    padding: SPACING.md,
    marginTop: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.info,
  },
  feedbackText: {
    color: '#1a1a1a',
    fontSize: FONTS.sizes.md,
    marginLeft: SPACING.sm,
    flex: 1,
    lineHeight: 22,
  },
  tipBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(139, 105, 20, 0.1)',
    borderRadius: 10,
    padding: SPACING.md,
    marginTop: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: '#8B6914',
  },
  tipText: {
    color: '#5c4a14',
    fontSize: FONTS.sizes.sm,
    marginLeft: SPACING.sm,
    flex: 1,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(156, 39, 176, 0.08)',
    borderRadius: 10,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  itemInfo: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  itemName: {
    fontFamily: 'Montserrat_600SemiBold',
    color: '#7B1FA2',
    fontSize: FONTS.sizes.md,
  },
  itemDesc: {
    color: '#666666',
    fontSize: FONTS.sizes.sm,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(230, 81, 0, 0.08)',
    borderRadius: 10,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  badgeInfo: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  badgeName: {
    fontFamily: 'Montserrat_600SemiBold',
    color: '#E65100',
    fontSize: FONTS.sizes.md,
  },
  badgeDesc: {
    color: '#666666',
    fontSize: FONTS.sizes.sm,
    marginTop: 2,
  },
  closeButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  closeButtonText: {
    fontFamily: 'Montserrat_700Bold',
    color: '#202020',
    fontSize: FONTS.sizes.lg,
  },
});
