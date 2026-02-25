import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../src/store/gameStore';
import { PixelAvatar } from '../src/components/PixelAvatar';
import { SafeAreaView } from 'react-native-safe-area-context';

const AVATAR_COLORS = [
  '#4CAF50', '#2196F3', '#FF9800', '#9C27B0', 
  '#F44336', '#00BCD4', '#FFEB3B', '#E91E63'
];

export default function CreateCharacterScreen() {
  const router = useRouter();
  const { createPlayer } = useGameStore();
  const [avatarName, setAvatarName] = useState('');
  const [selectedColor, setSelectedColor] = useState(AVATAR_COLORS[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!avatarName.trim()) {
      setError('Choisis un nom pour ton personnage');
      return;
    }

    if (avatarName.length < 2) {
      setError('Le nom doit contenir au moins 2 caractères');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await createPlayer(avatarName.trim());
      router.replace('/home');
    } catch (err: any) {
      const message = err.response?.data?.detail || 'Erreur lors de la création';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Back button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Crée ton personnage</Text>
            <Text style={styles.subtitle}>
              Tu rejoins NOVA Corp en tant que nouvel employé
            </Text>
          </View>

          {/* Avatar Preview */}
          <View style={styles.avatarPreview}>
            <PixelAvatar 
              color={selectedColor} 
              size={120} 
              name={avatarName || 'Ton nom'}
            />
          </View>

          {/* Color Selection */}
          <View style={styles.colorSection}>
            <Text style={styles.sectionLabel}>Couleur</Text>
            <View style={styles.colorGrid}>
              {AVATAR_COLORS.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    selectedColor === color && styles.colorOptionSelected,
                  ]}
                  onPress={() => setSelectedColor(color)}
                >
                  {selectedColor === color && (
                    <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Name Input */}
          <View style={styles.nameSection}>
            <Text style={styles.sectionLabel}>Nom du personnage</Text>
            {error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : null}
            <TextInput
              style={styles.nameInput}
              placeholder="Entre ton nom..."
              placeholderTextColor="#666"
              value={avatarName}
              onChangeText={setAvatarName}
              maxLength={20}
            />
          </View>

          {/* Stats Preview */}
          <View style={styles.statsPreview}>
            <Text style={styles.sectionLabel}>Stats de départ</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Ionicons name="chatbubble" size={20} color="#4CAF50" />
                <Text style={styles.statName}>Communication</Text>
                <Text style={styles.statValue}>5</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="trophy" size={20} color="#FFD700" />
                <Text style={styles.statName}>Leadership</Text>
                <Text style={styles.statValue}>5</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="shield" size={20} color="#2196F3" />
                <Text style={styles.statName}>Résilience</Text>
                <Text style={styles.statValue}>5</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="flash" size={20} color="#FF9800" />
                <Text style={styles.statName}>Influence</Text>
                <Text style={styles.statValue}>5</Text>
              </View>
            </View>
          </View>

          {/* Create Button */}
          <TouchableOpacity
            style={[styles.createButton, isLoading && styles.createButtonDisabled]}
            onPress={handleCreate}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="rocket" size={24} color="#FFFFFF" />
                <Text style={styles.createButtonText}>Commencer l'aventure</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a1a',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  backButton: {
    marginBottom: 20,
  },
  header: {
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
  },
  avatarPreview: {
    alignItems: 'center',
    marginBottom: 30,
  },
  colorSection: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
    fontWeight: '600',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorOption: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  nameSection: {
    marginBottom: 24,
  },
  errorText: {
    color: '#F44336',
    fontSize: 13,
    marginBottom: 8,
  },
  nameInput: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    color: '#FFFFFF',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#333',
  },
  statsPreview: {
    marginBottom: 30,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statItem: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 12,
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  statName: {
    color: '#CCCCCC',
    fontSize: 12,
    flex: 1,
    marginLeft: 8,
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    paddingVertical: 16,
    marginTop: 10,
  },
  createButtonDisabled: {
    opacity: 0.7,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
});
