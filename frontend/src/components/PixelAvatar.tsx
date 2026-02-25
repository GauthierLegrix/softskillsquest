import React from 'react';
import { View, StyleSheet, Text } from 'react-native';

interface PixelAvatarProps {
  color: string;
  size?: number;
  name?: string;
  emote?: string;
}

export const PixelAvatar: React.FC<PixelAvatarProps> = ({ 
  color, 
  size = 48, 
  name,
  emote 
}) => {
  const pixelSize = size / 8;
  
  // Simple pixel art face pattern
  const facePattern = [
    [0, 0, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 1, 1, 1, 1, 0],
    [1, 1, 2, 1, 1, 2, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 3, 3, 1, 1, 1],
    [0, 1, 1, 1, 1, 1, 1, 0],
    [0, 0, 1, 1, 1, 1, 0, 0],
  ];
  
  // Emote variations
  const getEmotePattern = () => {
    switch (emote) {
      case 'angry':
        return [
          [0, 0, 1, 1, 1, 1, 0, 0],
          [0, 1, 1, 1, 1, 1, 1, 0],
          [1, 2, 2, 1, 1, 2, 2, 1],
          [1, 1, 2, 1, 1, 2, 1, 1],
          [1, 1, 1, 1, 1, 1, 1, 1],
          [1, 1, 3, 3, 3, 3, 1, 1],
          [0, 1, 1, 1, 1, 1, 1, 0],
          [0, 0, 1, 1, 1, 1, 0, 0],
        ];
      case 'smirk':
        return [
          [0, 0, 1, 1, 1, 1, 0, 0],
          [0, 1, 1, 1, 1, 1, 1, 0],
          [1, 1, 2, 1, 1, 2, 1, 1],
          [1, 1, 1, 1, 1, 1, 1, 1],
          [1, 1, 1, 1, 1, 1, 1, 1],
          [1, 1, 3, 3, 3, 1, 1, 1],
          [0, 1, 1, 1, 3, 3, 1, 0],
          [0, 0, 1, 1, 1, 1, 0, 0],
        ];
      case 'worried':
        return [
          [0, 0, 1, 1, 1, 1, 0, 0],
          [0, 1, 2, 1, 1, 2, 1, 0],
          [1, 1, 2, 1, 1, 2, 1, 1],
          [1, 1, 1, 1, 1, 1, 1, 1],
          [1, 1, 1, 1, 1, 1, 1, 1],
          [1, 1, 1, 3, 3, 1, 1, 1],
          [0, 1, 1, 1, 1, 1, 1, 0],
          [0, 0, 1, 1, 1, 1, 0, 0],
        ];
      default:
        return facePattern;
    }
  };
  
  const pattern = getEmotePattern();
  
  const getPixelColor = (value: number) => {
    switch (value) {
      case 0: return 'transparent';
      case 1: return color;
      case 2: return '#FFFFFF'; // Eyes
      case 3: return '#333333'; // Mouth
      default: return color;
    }
  };
  
  return (
    <View style={styles.container}>
      <View style={[styles.avatar, { width: size, height: size }]}>
        {pattern.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((pixel, colIndex) => (
              <View
                key={colIndex}
                style={[
                  styles.pixel,
                  {
                    width: pixelSize,
                    height: pixelSize,
                    backgroundColor: getPixelColor(pixel),
                  },
                ]}
              />
            ))}
          </View>
        ))}
      </View>
      {name && <Text style={styles.name} numberOfLines={1}>{name}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  avatar: {
    flexDirection: 'column',
    borderRadius: 4,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
  },
  pixel: {
    // Individual pixel
  },
  name: {
    marginTop: 4,
    fontSize: 10,
    color: '#FFFFFF',
    textAlign: 'center',
    maxWidth: 60,
  },
});
