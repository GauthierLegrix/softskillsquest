import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS } from '../theme/colors';

interface AnimatedSkillBarProps {
  skill: string;
  value: number;
  color: string;
  icon: string;
  index: number;
}

export const AnimatedSkillBar: React.FC<AnimatedSkillBarProps> = ({
  skill,
  value,
  color,
  icon,
  index,
}) => {
  const slideAnim = useRef(new Animated.Value(30)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const barWidthAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Staggered entrance animation
    const delay = index * 150;
    
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        // Slide in from right
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        // Fade in
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Bar fill animation (delayed)
    Animated.sequence([
      Animated.delay(delay + 300),
      Animated.spring(barWidthAnim, {
        toValue: Math.min(100, value),
        tension: 30,
        friction: 10,
        useNativeDriver: false,
      }),
    ]).start();

    // Subtle pulse animation on the icon
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [value, index]);

  const barWidth = barWidthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View
      style={[
        styles.keySkillItem,
        {
          opacity: opacityAnim,
          transform: [{ translateX: slideAnim }],
        },
      ]}
    >
      <Animated.View
        style={[
          styles.keySkillIconCircle,
          { 
            backgroundColor: `${color}15`,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      >
        <Ionicons name={icon as any} size={20} color={color} />
      </Animated.View>
      <View style={styles.keySkillInfo}>
        <View style={styles.keySkillNameRow}>
          <Text style={styles.keySkillName}>
            {skill.charAt(0).toUpperCase() + skill.slice(1)}
          </Text>
          <Text style={[styles.keySkillValue, { color }]}>{value}</Text>
        </View>
        <View style={styles.keySkillBarBg}>
          <Animated.View
            style={[
              styles.keySkillBarFill,
              { 
                width: barWidth,
                backgroundColor: color,
              },
            ]}
          />
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  keySkillItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  keySkillIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  keySkillInfo: {
    flex: 1,
  },
  keySkillNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  keySkillName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
  },
  keySkillValue: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.md,
  },
  keySkillBarBg: {
    height: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  keySkillBarFill: {
    height: '100%',
    borderRadius: 3,
  },
});

export default AnimatedSkillBar;
