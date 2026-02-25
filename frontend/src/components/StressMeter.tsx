import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING } from '../theme/colors';

interface StressMeterProps {
  value: number;
  compact?: boolean;
}

export const StressMeter: React.FC<StressMeterProps> = ({ value, compact = false }) => {
  const getStressColor = () => {
    if (value <= 30) return COLORS.success;
    if (value <= 60) return COLORS.warning;
    return COLORS.error;
  };
  
  const getStressLabel = () => {
    if (value <= 30) return 'D\u00e9tendu';
    if (value <= 60) return 'Tendu';
    return 'Stress\u00e9';
  };
  
  const color = getStressColor();
  
  if (compact) {
    return (
      <View style={styles.compactContainer}>
        <Ionicons name="pulse" size={16} color={color} />
        <View style={styles.compactBar}>
          <View style={[styles.compactFill, { width: `${value}%`, backgroundColor: color }]} />
        </View>
        <Text style={[styles.compactValue, { color }]}>{value}</Text>
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="pulse" size={20} color={color} />
        <Text style={styles.label}>Stress</Text>
        <Text style={[styles.statusLabel, { color }]}>{getStressLabel()}</Text>
      </View>
      <View style={styles.barContainer}>
        <View style={[styles.barFill, { width: `${value}%`, backgroundColor: color }]} />
      </View>
      <Text style={[styles.value, { color }]}>{value}/100</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 8,
    padding: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  label: {
    color: COLORS.textPrimary,
    fontSize: FONTS.sizes.md,
    fontWeight: 'bold',
    marginLeft: SPACING.sm,
    flex: 1,
  },
  statusLabel: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '500',
  },
  barContainer: {
    height: 8,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  value: {
    fontSize: FONTS.sizes.sm,
    textAlign: 'right',
    marginTop: 4,
  },
  // Compact styles
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  compactBar: {
    width: 50,
    height: 6,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 3,
    marginHorizontal: 6,
    overflow: 'hidden',
  },
  compactFill: {
    height: '100%',
    borderRadius: 3,
  },
  compactValue: {
    fontSize: FONTS.sizes.sm,
    fontWeight: 'bold',
    width: 24,
  },
});
