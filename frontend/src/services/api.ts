import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'https://quest-builder-dev.preview.emergentagent.com';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token storage helpers
const getToken = async (): Promise<string | null> => {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem('auth_token');
  }
  return SecureStore.getItemAsync('auth_token');
};

const setToken = async (token: string): Promise<void> => {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem('auth_token', token);
  } else {
    await SecureStore.setItemAsync('auth_token', token);
  }
};

const removeToken = async (): Promise<void> => {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem('auth_token');
  } else {
    await SecureStore.deleteItemAsync('auth_token');
  }
};

// Add auth header interceptor
api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  register: async (email: string, password: string, username: string, role: string = 'collaborateur', selectedAvatar: string = 'homme_1') => {
    const response = await api.post('/auth/register', { email, password, username, role, selected_avatar: selectedAvatar });
    await setToken(response.data.access_token);
    return response.data;
  },
  
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    await setToken(response.data.access_token);
    return response.data;
  },
  
  logout: async () => {
    await removeToken();
  },
  
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
  
  checkAuth: async () => {
    const token = await getToken();
    return !!token;
  },
};

// Player API
export const playerAPI = {
  create: async (avatarName: string) => {
    const response = await api.post('/player/create', { avatar_name: avatarName });
    return response.data;
  },
  
  get: async () => {
    const response = await api.get('/player');
    return response.data;
  },
  
  updateStats: async (statsUpdate: Record<string, number>) => {
    const response = await api.put('/player/stats', statsUpdate);
    return response.data;
  },
  
  getRelationships: async () => {
    const response = await api.get('/player/relationships');
    return response.data;
  },
  
  updateRelationship: async (npcId: string, delta: number) => {
    const response = await api.put(`/player/relationship/${npcId}?delta=${delta}`);
    return response.data;
  },
};

// NPC API
export const npcAPI = {
  getAll: async () => {
    const response = await api.get('/npcs');
    return response.data;
  },
  
  get: async (npcId: string) => {
    const response = await api.get(`/npcs/${npcId}`);
    return response.data;
  },
};

// Quest API
export const questAPI = {
  getAvailable: async () => {
    const response = await api.get('/quests');
    return response.data;
  },
  
  get: async (questId: string) => {
    const response = await api.get(`/quests/${questId}`);
    return response.data;
  },
  
  start: async (questId: string) => {
    const response = await api.post(`/quests/${questId}/start`);
    return response.data;
  },
  
  applyChoice: async (questId: string, choiceId: string, effects: any[]) => {
    const response = await api.post(`/quests/${questId}/choice`, {
      quest_id: questId,
      choice_id: choiceId,
      effects,
    });
    return response.data;
  },
  
  complete: async (questId: string) => {
    const response = await api.post(`/quests/${questId}/complete`);
    return response.data;
  },
};

// Save API
export const saveAPI = {
  save: async () => {
    const response = await api.post('/save');
    return response.data;
  },
  
  load: async () => {
    const response = await api.get('/save');
    return response.data;
  },
};

export default api;
