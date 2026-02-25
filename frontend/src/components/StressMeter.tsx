import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface StressMeterProps {
  value: number;
  compact?: boolean;
}

export const StressMeter: React.FC<StressMeterProps> = ({ value, compact = false }) => {
  const getStressColor = () => {
    if (value <= 30) return '#4CAF50';
    if (value <= 60) return '#FF9800';
    return '#F44336';
  };
  
  const getStressLabel = () => {
    if (value <= 30) return 'Détendu';
    if (value <= 60) return 'Tendu';
    return 'Stressé';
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
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 8,
    padding: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 8,
    flex: 1,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  barContainer: {
    height: 8,
    backgroundColor: '#333',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  value: {
    fontSize: 12,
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
    backgroundColor: '#333',
    borderRadius: 3,
    marginHorizontal: 6,
    overflow: 'hidden',
  },
  compactFill: {
    height: '100%',
    borderRadius: 3,
  },
  compactValue: {
    fontSize: 12,
    fontWeight: 'bold',
    width: 24,
  },
});
