// Theme colors - New brand colors (Light theme)
export const COLORS = {
  // Primary colors (brand)
  primary: '#feeb17',        // Yellow - dominant
  primaryDark: '#e6d415',    // Darker yellow
  primaryLight: '#fff44f',   // Lighter yellow
  
  // Secondary/Accent colors
  white: '#ffffff',
  dark: '#202020',
  pink: '#d82887',
  green: '#26a94f',
  orange: '#ef7c19',
  blue: '#108bcc',
  
  // Background colors (WHITE THEME)
  background: '#ffffff',     // White background
  backgroundLight: '#f5f5f5',
  backgroundCard: '#f0f0f0',
  
  // Text colors (adapted for white background)
  textPrimary: '#202020',    // Dark text on white
  textSecondary: '#666666',
  textYellow: '#d4a500',     // Darker yellow for readability on white
  
  // Status colors (using brand colors)
  success: '#26a94f',        // Green
  warning: '#ef7c19',        // Orange
  error: '#d82887',          // Pink
  info: '#108bcc',           // Blue
  
  // NPC colors (for avatar accents)
  npcColors: {
    marc: '#d82887',
    sarah: '#108bcc',
    julien: '#26a94f',
    amina: '#9370DB',
    thomas: '#feeb17',
    clara: '#d82887',
    hugo: '#708090',
    lea: '#ef7c19',
    antoine: '#2F4F4F',
    sofia: '#800080',
    lucas: '#108bcc',
    emma: '#FFA07A',
  },
  
  // Office map colors
  floor: '#e0e0e0',
  wall: '#c0c0c0',
  furniture: '#d0d0d0',
  desk: '#8B7355',
  chair: '#a0a0a0',
  plant: '#26a94f',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const FONTS = {
  family: 'Montserrat',
  sizes: {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
    title: 40,
  },
  weights: {
    light: '300',
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
};

// Career roles and their associated soft skills
export const CAREER_ROLES = {
  COLLABORATEUR: {
    id: 'collaborateur',
    title: 'Collaborateur',
    level: 1,
    softSkills: ['Communication', 'Résilience', 'Organisation'],
    promotionThreshold: 65,
  },
  CHEF_DE_PROJET: {
    id: 'chef_de_projet',
    title: 'Chef de projet',
    level: 2,
    softSkills: ['Organisation', 'Influence', 'Communication'],
    promotionThreshold: 70,
  },
  LEAD: {
    id: 'lead',
    title: 'Lead / Référent',
    level: 3,
    softSkills: ['Influence', 'Analyse', 'Leadership'],
    promotionThreshold: 72,
  },
  MANAGER: {
    id: 'manager',
    title: 'Manager',
    level: 4,
    softSkills: ['Leadership', 'Relationnel', 'Communication'],
    promotionThreshold: 75,
  },
  HEAD_OF: {
    id: 'head_of',
    title: 'Head of',
    level: 5,
    softSkills: ['Organisation', 'Leadership', 'Influence'],
    promotionThreshold: 80,
  },
  DIRECTOR: {
    id: 'director',
    title: 'Director',
    level: 6,
    softSkills: ['Analyse', 'Leadership', 'Résilience'],
    promotionThreshold: 85,
  },
  CEO: {
    id: 'ceo',
    title: 'CEO',
    level: 7,
    softSkills: ['Leadership', 'Influence', 'Communication'],
    promotionThreshold: 100,
  },
};
