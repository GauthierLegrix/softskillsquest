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
              <Ionicons name="trophy" size={50} color={COLORS.primary} />
              <Text style={styles.title}>Qu\u00eate Termin\u00e9e !</Text>
            </View>
            
            {/* XP Gain */}
            <View style={styles.xpSection}>
              <Text style={styles.xpText}>+{data.xp_gained} XP</Text>
              {data.level_up && (
                <View style={styles.levelUpBadge}>
                  <Ionicons name="arrow-up" size={16} color={COLORS.primary} />
                  <Text style={styles.levelUpText}>Niveau {data.level} !</Text>
                </View>
              )}
            </View>
            
            {/* Debrief */}
            {data.debrief && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  <Ionicons name="school" size={18} color={COLORS.success} /> {data.debrief.headline}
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
                    <Ionicons name="chatbubble" size={16} color={COLORS.info} />
                    <Text style={styles.feedbackText}>{data.feedback}</Text>
                  </View>
                )}
                
                {/* Tip */}
                {data.debrief.next_tip && (
                  <View style={styles.tipBox}>
                    <Ionicons name="bulb" size={16} color={COLORS.primary} />
                    <Text style={styles.tipText}>{data.debrief.next_tip}</Text>
                  </View>
                )}
              </View>
            )}
            
            {/* Items received */}
            {data.items_received?.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  <Ionicons name="cube" size={18} color="#9C27B0" /> Objets re\u00e7us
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
                  <Ionicons name="medal" size={18} color={COLORS.warning} /> Badges obtenus
                </Text>
                {data.badges_received.map((badge: any, index: number) => (
                  <View key={index} style={styles.badgeRow}>
                    <Ionicons name="ribbon" size={24} color={COLORS.warning} />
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
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 16,
    padding: SPACING.lg,
    maxHeight: '90%',
    borderWidth: 3,
    borderColor: COLORS.primary,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginTop: SPACING.sm,
  },
  xpSection: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  xpText: {
    fontSize: FONTS.sizes.title,
    fontWeight: 'bold',
    color: COLORS.success,
  },
  levelUpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
    marginTop: SPACING.sm,
  },
  levelUpText: {
    color: COLORS.primary,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  skillBadge: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    borderRadius: 8,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  skillName: {
    color: COLORS.success,
    fontWeight: 'bold',
    fontSize: FONTS.sizes.sm,
  },
  skillLevel: {
    color: '#81C784',
    fontSize: FONTS.sizes.xs,
  },
  feedbackBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(33, 150, 243, 0.1)',
    borderRadius: 8,
    padding: SPACING.md,
    marginTop: SPACING.md,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.info,
  },
  feedbackText: {
    color: COLORS.textPrimary,
    fontSize: FONTS.sizes.md,
    marginLeft: SPACING.sm,
    flex: 1,
    lineHeight: 20,
  },
  tipBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderRadius: 8,
    padding: SPACING.md,
    marginTop: SPACING.md,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  tipText: {
    color: COLORS.primary,
    fontSize: FONTS.sizes.sm,
    marginLeft: SPACING.sm,
    flex: 1,
    fontStyle: 'italic',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(156, 39, 176, 0.1)',
    borderRadius: 8,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  itemInfo: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  itemName: {
    color: '#CE93D8',
    fontWeight: 'bold',
    fontSize: FONTS.sizes.md,
  },
  itemDesc: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 152, 0, 0.1)',
    borderRadius: 8,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  badgeInfo: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  badgeName: {
    color: '#FFB74D',
    fontWeight: 'bold',
    fontSize: FONTS.sizes.md,
  },
  badgeDesc: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
    marginTop: 2,
  },
  closeButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  closeButtonText: {
    color: COLORS.background,
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
  },
});
