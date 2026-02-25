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
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../src/store/gameStore';
import { TopDownAvatar } from '../src/components/TopDownAvatar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';

const AVATAR_COLORS = [
  '#FFD700', '#2196F3', '#FF9800', '#9C27B0', 
  '#F44336', '#00BCD4', '#4CAF50', '#E91E63'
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
      setError('Le nom doit contenir au moins 2 caract\u00e8res');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await createPlayer(avatarName.trim());
      router.replace('/home');
    } catch (err: any) {
      const message = err.response?.data?.detail || 'Erreur lors de la cr\u00e9ation';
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
            <Ionicons name="arrow-back" size={24} color={COLORS.primary} />
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <Image
              source={require('../assets/images/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.title}>Cr\u00e9e ton personnage</Text>
            <Text style={styles.subtitle}>
              Tu rejoins NOVA Corp en tant que nouvel employ\u00e9
            </Text>
          </View>

          {/* Avatar Preview */}
          <View style={styles.avatarPreview}>
            <TopDownAvatar 
              color={selectedColor} 
              size={100} 
              isPlayer
              direction={180}
            />
            <Text style={styles.avatarName}>{avatarName || 'Ton nom'}</Text>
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
                    <Ionicons name="checkmark" size={20} color={COLORS.background} />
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
              placeholderTextColor={COLORS.textSecondary}
              value={avatarName}
              onChangeText={setAvatarName}
              maxLength={20}
            />
          </View>

          {/* Stats Preview */}
          <View style={styles.statsPreview}>
            <Text style={styles.sectionLabel}>Stats de d\u00e9part</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Ionicons name="chatbubble" size={20} color={COLORS.primary} />
                <Text style={styles.statName}>Communication</Text>
                <Text style={styles.statValue}>5</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="trophy" size={20} color={COLORS.primary} />
                <Text style={styles.statName}>Leadership</Text>
                <Text style={styles.statValue}>5</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="shield" size={20} color={COLORS.primary} />
                <Text style={styles.statName}>R\u00e9silience</Text>
                <Text style={styles.statValue}>5</Text>
              </View>
              <View style={styles.statItem}>
                <Ionicons name="flash" size={20} color={COLORS.primary} />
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
              <ActivityIndicator color={COLORS.background} />
            ) : (
              <>
                <Ionicons name="rocket" size={24} color={COLORS.background} />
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
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
  },
  backButton: {
    marginBottom: SPACING.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  logo: {
    width: 160,
    height: 100,
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: FONTS.sizes.xxl,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  avatarPreview: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  avatarName: {
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
  },
  colorSection: {
    marginBottom: SPACING.lg,
  },
  sectionLabel: {
    fontSize: FONTS.sizes.md,
    color: COLORS.primary,
    marginBottom: SPACING.md,
    fontWeight: '600',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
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
    borderColor: COLORS.textPrimary,
  },
  nameSection: {
    marginBottom: SPACING.lg,
  },
  errorText: {
    color: COLORS.error,
    fontSize: FONTS.sizes.sm,
    marginBottom: SPACING.sm,
  },
  nameInput: {
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 12,
    padding: SPACING.md,
    color: COLORS.textPrimary,
    fontSize: FONTS.sizes.lg,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  statsPreview: {
    marginBottom: SPACING.xl,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  statItem: {
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 12,
    padding: SPACING.md,
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  statName: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
    flex: 1,
    marginLeft: SPACING.sm,
  },
  statValue: {
    color: COLORS.primary,
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: SPACING.md,
    marginTop: SPACING.md,
  },
  createButtonDisabled: {
    opacity: 0.7,
  },
  createButtonText: {
    color: COLORS.background,
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    marginLeft: SPACING.sm,
  },
});
