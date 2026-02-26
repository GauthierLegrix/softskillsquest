import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface PointsToastProps {
  visible: boolean;
  points: number;
  type: 'promotion' | 'xp' | 'stat';
  label?: string;
  onHide: () => void;
}

export const PointsToast: React.FC<PointsToastProps> = ({
  visible,
  points,
  type,
  label,
  onHide,
}) => {
  const translateY = useRef(new Animated.Value(-100)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (visible) {
      // Animate in
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 50,
          friction: 7,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 100,
          friction: 5,
        }),
      ]).start();

      // Auto-hide after 2.5 seconds
      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(translateY, {
            toValue: -100,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start(() => {
          onHide();
        });
      }, 2500);

      return () => clearTimeout(timer);
    }
  }, [visible]);

  if (!visible) return null;

  const isPositive = points > 0;
  const backgroundColor = isPositive ? '#2E7D32' : '#C62828';
  const icon = isPositive ? 'arrow-up-circle' : 'arrow-down-circle';
  
  const getTypeIcon = () => {
    switch (type) {
      case 'promotion':
        return 'trending-up';
      case 'xp':
        return 'star';
      case 'stat':
        return 'stats-chart';
      default:
        return 'trophy';
    }
  };

  const getTypeLabel = () => {
    if (label) return label;
    switch (type) {
      case 'promotion':
        return 'Points Promotion';
      case 'xp':
        return 'XP';
      case 'stat':
        return 'Stats';
      default:
        return '';
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY }, { scale }],
          opacity,
          backgroundColor,
        },
      ]}
    >
      <View style={styles.iconContainer}>
        <Ionicons name={getTypeIcon()} size={28} color="#FFF" />
      </View>
      
      <View style={styles.content}>
        <Text style={styles.label}>{getTypeLabel()}</Text>
        <View style={styles.pointsRow}>
          <Ionicons 
            name={icon} 
            size={20} 
            color={isPositive ? '#A5D6A7' : '#EF9A9A'} 
          />
          <Text style={[styles.points, { color: isPositive ? '#A5D6A7' : '#EF9A9A' }]}>
            {isPositive ? '+' : ''}{points}
          </Text>
        </View>
      </View>
      
      <View style={styles.decoration}>
        <Ionicons 
          name={isPositive ? 'sparkles' : 'alert-circle'} 
          size={16} 
          color="rgba(255,255,255,0.5)" 
        />
      </View>
    </Animated.View>
  );
};

// Multiple toasts manager for showing several point gains at once
interface ToastItem {
  id: string;
  points: number;
  type: 'promotion' | 'xp' | 'stat';
  label?: string;
}

interface PointsToastManagerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const PointsToastManager: React.FC<PointsToastManagerProps> = ({
  toasts,
  onDismiss,
}) => {
  return (
    <View style={styles.managerContainer} pointerEvents="none">
      {toasts.map((toast, index) => (
        <Animated.View
          key={toast.id}
          style={[styles.toastWrapper, { marginTop: index * 80 }]}
        >
          <PointsToast
            visible={true}
            points={toast.points}
            type={toast.type}
            label={toast.label}
            onHide={() => onDismiss(toast.id)}
          />
        </Animated.View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    minWidth: 200,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  label: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  points: {
    fontSize: 24,
    fontWeight: '800',
    marginLeft: 4,
  },
  decoration: {
    marginLeft: 8,
  },
  managerContainer: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    zIndex: 9999,
    alignItems: 'center',
  },
  toastWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});

export default PointsToast;
