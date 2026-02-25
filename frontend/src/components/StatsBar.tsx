import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface StatsBarProps {
  label: string;
  value: number;
  maxValue?: number;
  color?: string;
  showValue?: boolean;
}

export const StatsBar: React.FC<StatsBarProps> = ({
  label,
  value,
  maxValue = 100,
  color = '#4CAF50',
  showValue = true,
}) => {
  const percentage = (value / maxValue) * 100;
  
  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {showValue && <Text style={styles.value}>{value}</Text>}
      </View>
      <View style={styles.barBackground}>
        <View 
          style={[
            styles.barFill, 
            { width: `${percentage}%`, backgroundColor: color }
          ]} 
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  label: {
    fontSize: 12,
    color: '#CCCCCC',
    fontWeight: '500',
  },
  value: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  barBackground: {
    height: 8,
    backgroundColor: '#333333',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
});
