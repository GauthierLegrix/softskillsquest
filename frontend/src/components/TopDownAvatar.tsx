import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS } from '../theme/colors';

interface TopDownAvatarProps {
  size?: number;
  color: string;
  direction?: number; // 0-360 degrees, 0 = up
  isPlayer?: boolean;
  isMoving?: boolean;
}

export const TopDownAvatar: React.FC<TopDownAvatarProps> = ({
  size = 40,
  color,
  direction = 180,
  isPlayer = false,
  isMoving = false,
}) => {
  // Convert direction to radians for positioning the direction indicator
  const radians = (direction - 90) * (Math.PI / 180);
  const indicatorDistance = size * 0.35;
  const indicatorX = Math.cos(radians) * indicatorDistance;
  const indicatorY = Math.sin(radians) * indicatorDistance;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Body circle */}
      <View
        style={[
          styles.body,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            borderColor: isPlayer ? COLORS.primary : '#555',
            borderWidth: isPlayer ? 3 : 2,
          },
        ]}
      >
        {/* Inner body detail */}
        <View
          style={[
            styles.innerBody,
            {
              width: size * 0.7,
              height: size * 0.7,
              borderRadius: (size * 0.7) / 2,
              backgroundColor: isPlayer ? COLORS.primary : lightenColor(color, 20),
            },
          ]}
        />
      </View>

      {/* Direction indicator (head/face direction) */}
      <View
        style={[
          styles.directionIndicator,
          {
            width: size * 0.25,
            height: size * 0.25,
            borderRadius: (size * 0.25) / 2,
            backgroundColor: '#FFF',
            left: size / 2 - (size * 0.125) + indicatorX,
            top: size / 2 - (size * 0.125) + indicatorY,
          },
        ]}
      />

      {/* Moving animation dots */}
      {isMoving && (
        <>
          <View style={[styles.moveDot, { left: -4, top: size / 2 - 2 }]} />
          <View style={[styles.moveDot, { right: -4, top: size / 2 - 2 }]} />
        </>
      )}
    </View>
  );
};

const lightenColor = (color: string, percent: number): string => {
  const num = parseInt(color.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = ((num >> 8) & 0x00ff) + amt;
  const B = (num & 0x0000ff) + amt;
  return (
    '#' +
    (
      0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255)
    )
      .toString(16)
      .slice(1)
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  body: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  innerBody: {
    opacity: 0.3,
  },
  directionIndicator: {
    position: 'absolute',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1,
    elevation: 2,
  },
  moveDot: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 215, 0, 0.5)',
  },
});
