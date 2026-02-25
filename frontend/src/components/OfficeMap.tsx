import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { COLORS } from '../theme/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MAP_SCALE = 0.9;
const MAP_WIDTH = SCREEN_WIDTH * MAP_SCALE;
const MAP_HEIGHT = MAP_WIDTH * 1.2; // Aspect ratio

// Office layout definition
export const OFFICE_LAYOUT = {
  width: MAP_WIDTH,
  height: MAP_HEIGHT,
  
  // Room definitions with positions and sizes (relative to map)
  rooms: [
    {
      id: 'open_space',
      name: 'Open Space',
      x: 0.05,
      y: 0.4,
      width: 0.55,
      height: 0.35,
      color: '#2A2A2A',
    },
    {
      id: 'meeting_small',
      name: 'Salle de r\u00e9union',
      x: 0.65,
      y: 0.05,
      width: 0.3,
      height: 0.25,
      color: '#252525',
    },
    {
      id: 'meeting_large',
      name: 'Conf\u00e9rence',
      x: 0.65,
      y: 0.35,
      width: 0.3,
      height: 0.3,
      color: '#252525',
    },
    {
      id: 'manager_office',
      name: 'Bureau Manager',
      x: 0.05,
      y: 0.05,
      width: 0.25,
      height: 0.2,
      color: '#2D2D2D',
    },
    {
      id: 'hr_office',
      name: 'RH',
      x: 0.35,
      y: 0.05,
      width: 0.25,
      height: 0.2,
      color: '#2D2D2D',
    },
    {
      id: 'lounge',
      name: 'D\u00e9tente',
      x: 0.05,
      y: 0.8,
      width: 0.3,
      height: 0.15,
      color: '#1E1E1E',
    },
    {
      id: 'cafeteria',
      name: 'Caf\u00e9t\u00e9ria',
      x: 0.4,
      y: 0.8,
      width: 0.25,
      height: 0.15,
      color: '#1E1E1E',
    },
    {
      id: 'corridor',
      name: 'Couloir',
      x: 0.05,
      y: 0.28,
      width: 0.9,
      height: 0.08,
      color: '#333333',
    },
  ],
  
  // Furniture items
  furniture: [
    // Open space desks (4 rows of desks)
    { type: 'desk', x: 0.1, y: 0.45, width: 0.12, height: 0.06 },
    { type: 'desk', x: 0.25, y: 0.45, width: 0.12, height: 0.06 },
    { type: 'desk', x: 0.4, y: 0.45, width: 0.12, height: 0.06 },
    { type: 'desk', x: 0.1, y: 0.55, width: 0.12, height: 0.06 },
    { type: 'desk', x: 0.25, y: 0.55, width: 0.12, height: 0.06 },
    { type: 'desk', x: 0.4, y: 0.55, width: 0.12, height: 0.06 },
    { type: 'desk', x: 0.1, y: 0.65, width: 0.12, height: 0.06 },
    { type: 'desk', x: 0.25, y: 0.65, width: 0.12, height: 0.06 },
    { type: 'desk', x: 0.4, y: 0.65, width: 0.12, height: 0.06 },
    
    // Meeting room table
    { type: 'table', x: 0.72, y: 0.1, width: 0.16, height: 0.12 },
    
    // Conference room table
    { type: 'table', x: 0.7, y: 0.42, width: 0.2, height: 0.16 },
    
    // Manager desk
    { type: 'desk', x: 0.12, y: 0.1, width: 0.1, height: 0.08 },
    
    // HR desk
    { type: 'desk', x: 0.42, y: 0.1, width: 0.1, height: 0.08 },
    
    // Lounge furniture
    { type: 'sofa', x: 0.08, y: 0.83, width: 0.12, height: 0.06 },
    { type: 'sofa', x: 0.22, y: 0.83, width: 0.08, height: 0.06 },
    
    // Cafeteria
    { type: 'table', x: 0.45, y: 0.84, width: 0.08, height: 0.06 },
    { type: 'table', x: 0.56, y: 0.84, width: 0.06, height: 0.06 },
    
    // Plants for decoration
    { type: 'plant', x: 0.58, y: 0.42 },
    { type: 'plant', x: 0.05, y: 0.75 },
    { type: 'plant', x: 0.62, y: 0.68 },
  ],
};

interface OfficeMapProps {
  children?: React.ReactNode;
}

export const OfficeMap: React.FC<OfficeMapProps> = ({ children }) => {
  return (
    <View style={[styles.mapContainer, { width: MAP_WIDTH, height: MAP_HEIGHT }]}>
      {/* Floor base */}
      <View style={styles.floor} />
      
      {/* Rooms */}
      {OFFICE_LAYOUT.rooms.map((room) => (
        <View
          key={room.id}
          style={[
            styles.room,
            {
              left: room.x * MAP_WIDTH,
              top: room.y * MAP_HEIGHT,
              width: room.width * MAP_WIDTH,
              height: room.height * MAP_HEIGHT,
              backgroundColor: room.color,
            },
          ]}
        >
          {/* Room walls */}
          <View style={styles.roomWallTop} />
          <View style={styles.roomWallLeft} />
        </View>
      ))}
      
      {/* Furniture */}
      {OFFICE_LAYOUT.furniture.map((item, index) => {
        if (item.type === 'desk') {
          return (
            <View
              key={`furniture-${index}`}
              style={[
                styles.desk,
                {
                  left: item.x * MAP_WIDTH,
                  top: item.y * MAP_HEIGHT,
                  width: (item.width || 0.1) * MAP_WIDTH,
                  height: (item.height || 0.05) * MAP_HEIGHT,
                },
              ]}
            >
              {/* Chair */}
              <View style={styles.chair} />
            </View>
          );
        }
        
        if (item.type === 'table') {
          return (
            <View
              key={`furniture-${index}`}
              style={[
                styles.table,
                {
                  left: item.x * MAP_WIDTH,
                  top: item.y * MAP_HEIGHT,
                  width: (item.width || 0.15) * MAP_WIDTH,
                  height: (item.height || 0.1) * MAP_HEIGHT,
                },
              ]}
            />
          );
        }
        
        if (item.type === 'sofa') {
          return (
            <View
              key={`furniture-${index}`}
              style={[
                styles.sofa,
                {
                  left: item.x * MAP_WIDTH,
                  top: item.y * MAP_HEIGHT,
                  width: (item.width || 0.1) * MAP_WIDTH,
                  height: (item.height || 0.05) * MAP_HEIGHT,
                },
              ]}
            />
          );
        }
        
        if (item.type === 'plant') {
          return (
            <View
              key={`furniture-${index}`}
              style={[
                styles.plant,
                {
                  left: item.x * MAP_WIDTH,
                  top: item.y * MAP_HEIGHT,
                },
              ]}
            />
          );
        }
        
        return null;
      })}
      
      {/* Characters layer */}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  mapContainer: {
    position: 'relative',
    backgroundColor: COLORS.floor,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  floor: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#1A1A1A',
  },
  room: {
    position: 'absolute',
    borderRadius: 4,
  },
  roomWallTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#505050',
  },
  roomWallLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 3,
    bottom: 0,
    backgroundColor: '#505050',
  },
  desk: {
    position: 'absolute',
    backgroundColor: '#5D4E37',
    borderRadius: 2,
    borderWidth: 1,
    borderColor: '#4A3F2D',
  },
  chair: {
    position: 'absolute',
    bottom: -8,
    left: '50%',
    marginLeft: -6,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#3A3A3A',
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  table: {
    position: 'absolute',
    backgroundColor: '#6B5B45',
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#5A4A35',
  },
  sofa: {
    position: 'absolute',
    backgroundColor: '#4A5568',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#3A4558',
  },
  plant: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#228B22',
    borderWidth: 2,
    borderColor: '#1A6B1A',
  },
});

export { MAP_WIDTH, MAP_HEIGHT };
