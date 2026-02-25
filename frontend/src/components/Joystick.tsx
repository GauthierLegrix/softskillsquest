import React, { useRef } from 'react';
import { View, StyleSheet, PanResponder, Animated } from 'react-native';
import { COLORS } from '../theme/colors';

interface JoystickProps {
  size?: number;
  onMove: (x: number, y: number) => void;
  onRelease: () => void;
}

export const Joystick: React.FC<JoystickProps> = ({
  size = 120,
  onMove,
  onRelease,
}) => {
  const knobSize = size * 0.4;
  const maxDistance = (size - knobSize) / 2;
  
  const pan = useRef(new Animated.ValueXY()).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        // Reset position on touch start
      },
      onPanResponderMove: (_, gesture) => {
        // Calculate distance from center
        const distance = Math.sqrt(gesture.dx ** 2 + gesture.dy ** 2);
        
        let newX = gesture.dx;
        let newY = gesture.dy;
        
        // Limit to circular boundary
        if (distance > maxDistance) {
          const angle = Math.atan2(gesture.dy, gesture.dx);
          newX = Math.cos(angle) * maxDistance;
          newY = Math.sin(angle) * maxDistance;
        }
        
        pan.setValue({ x: newX, y: newY });
        
        // Normalize to -1 to 1 range
        const normalizedX = newX / maxDistance;
        const normalizedY = newY / maxDistance;
        
        onMove(normalizedX, normalizedY);
      },
      onPanResponderRelease: () => {
        // Animate back to center
        Animated.spring(pan, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
          friction: 5,
        }).start();
        
        onRelease();
      },
    })
  ).current;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Outer ring */}
      <View
        style={[
          styles.outerRing,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
          },
        ]}
      >
        {/* Direction indicators */}
        <View style={[styles.directionLine, styles.lineVertical]} />
        <View style={[styles.directionLine, styles.lineHorizontal]} />
        
        {/* Knob */}
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.knob,
            {
              width: knobSize,
              height: knobSize,
              borderRadius: knobSize / 2,
              transform: pan.getTranslateTransform(),
            },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  outerRing: {
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderWidth: 3,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  directionLine: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 215, 0, 0.2)',
  },
  lineVertical: {
    width: 2,
    height: '60%',
  },
  lineHorizontal: {
    width: '60%',
    height: 2,
  },
  knob: {
    backgroundColor: COLORS.primary,
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
});
