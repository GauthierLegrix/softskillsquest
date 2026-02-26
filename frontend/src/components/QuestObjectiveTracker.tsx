import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS } from '../theme/colors';

interface Objective {
  id: string;
  type: string;
  text: string;
  zone?: { x_min: number; x_max: number; y_min: number; y_max: number };
  marker?: { x: number; y: number; icon: string; label: string };
  wait_seconds?: number;
  npcs?: string[];
}

interface QuestObjectiveTrackerProps {
  objectives: Objective[];
  currentObjectiveIndex: number;
  questTitle: string;
  onClose: () => void;
}

export const QuestObjectiveTracker: React.FC<QuestObjectiveTrackerProps> = ({
  objectives,
  currentObjectiveIndex,
  questTitle,
  onClose,
}) => {
  const currentObjective = objectives[currentObjectiveIndex];
  
  const getObjectiveIcon = (type: string, isCompleted: boolean, isCurrent: boolean) => {
    if (isCompleted) {
      return <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />;
    }
    if (isCurrent) {
      return <Ionicons name="radio-button-on" size={20} color={COLORS.primary} />;
    }
    return <Ionicons name="ellipse-outline" size={20} color="#999" />;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="flag" size={18} color={COLORS.primary} />
          <Text style={styles.questTitle} numberOfLines={1}>{questTitle}</Text>
        </View>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="chevron-down" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Current Objective - Highlighted */}
      {currentObjective && (
        <View style={styles.currentObjectiveContainer}>
          <View style={styles.objectiveNumber}>
            <Text style={styles.objectiveNumberText}>{currentObjectiveIndex + 1}</Text>
          </View>
          <View style={styles.currentObjectiveContent}>
            <Text style={styles.currentObjectiveLabel}>Objectif actuel</Text>
            <Text style={styles.currentObjectiveText}>{currentObjective.text}</Text>
          </View>
        </View>
      )}

      {/* Progress dots */}
      <View style={styles.progressContainer}>
        {objectives.map((obj, index) => (
          <View 
            key={obj.id} 
            style={[
              styles.progressDot,
              index < currentObjectiveIndex && styles.progressDotCompleted,
              index === currentObjectiveIndex && styles.progressDotCurrent,
            ]} 
          />
        ))}
      </View>

      {/* Progress text */}
      <Text style={styles.progressText}>
        {currentObjectiveIndex + 1} / {objectives.length}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.md,
    marginHorizontal: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  questTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 14,
    color: COLORS.dark,
    marginLeft: SPACING.xs,
    flex: 1,
  },
  closeBtn: {
    padding: 4,
  },
  currentObjectiveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9E6',
    borderRadius: 12,
    padding: SPACING.sm,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  objectiveNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  objectiveNumberText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 14,
    color: COLORS.dark,
  },
  currentObjectiveContent: {
    flex: 1,
  },
  currentObjectiveLabel: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 10,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  currentObjectiveText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 13,
    color: COLORS.dark,
    marginTop: 2,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SPACING.md,
    gap: 6,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e0e0e0',
  },
  progressDotCompleted: {
    backgroundColor: COLORS.success,
  },
  progressDotCurrent: {
    backgroundColor: COLORS.primary,
    width: 20,
  },
  progressText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
});

export default QuestObjectiveTracker;
