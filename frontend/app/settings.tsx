import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGameStore } from '../src/store/gameStore';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';
import api from '../src/services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const AVATAR_SIZE = 80;
const AVATAR_SPACING = 12;

// Player avatars
const PLAYER_AVATARS = [
  { id: 'homme_1', source: require('../assets/images/player_avatars/homme_1.png') },
  { id: 'homme_2', source: require('../assets/images/player_avatars/homme_2.png') },
  { id: 'homme_3', source: require('../assets/images/player_avatars/homme_3.png') },
  { id: 'homme_4', source: require('../assets/images/player_avatars/homme_4.png') },
  { id: 'femme_1', source: require('../assets/images/player_avatars/femme_1.png') },
  { id: 'femme_2', source: require('../assets/images/player_avatars/femme_2.png') },
  { id: 'femme_3', source: require('../assets/images/player_avatars/femme_3.png') },
  { id: 'femme_4', source: require('../assets/images/player_avatars/femme_4.png') },
];

export default function SettingsScreen() {
  const router = useRouter();
  const { player, loadPlayer } = useGameStore();
  const [isSaving, setIsSaving] = useState(false);
  
  // Find current avatar index
  const currentAvatarIndex = PLAYER_AVATARS.findIndex(a => a.id === player?.selected_avatar) || 0;
  const [selectedAvatarIndex, setSelectedAvatarIndex] = useState(currentAvatarIndex >= 0 ? currentAvatarIndex : 0);
  
  const flatListRef = useRef<FlatList>(null);

  const handleSaveAvatar = async () => {
    const selectedAvatar = PLAYER_AVATARS[selectedAvatarIndex].id;
    
    // Don't save if same avatar
    if (selectedAvatar === player?.selected_avatar) {
      Alert.alert('Info', 'Cet avatar est déjà sélectionné');
      return;
    }
    
    setIsSaving(true);
    try {
      await api.put('/player/avatar-selection', { selected_avatar: selectedAvatar });
      await loadPlayer();
      Alert.alert('Succès', 'Ton avatar a été mis à jour !');
    } catch (error) {
      console.error('Error saving avatar:', error);
      Alert.alert('Erreur', 'Impossible de sauvegarder l\'avatar');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / (AVATAR_SIZE + AVATAR_SPACING));
    if (index >= 0 && index < PLAYER_AVATARS.length) {
      setSelectedAvatarIndex(index);
    }
  };

  const scrollToAvatar = (index: number) => {
    flatListRef.current?.scrollToOffset({
      offset: index * (AVATAR_SIZE + AVATAR_SPACING),
      animated: true,
    });
    setSelectedAvatarIndex(index);
  };

  const renderAvatarItem = ({ item, index }: { item: typeof PLAYER_AVATARS[0]; index: number }) => {
    const isSelected = index === selectedAvatarIndex;
    const isCurrent = item.id === player?.selected_avatar;
    
    return (
      <TouchableOpacity
        onPress={() => scrollToAvatar(index)}
        style={[
          styles.avatarItem,
          isSelected && styles.avatarItemSelected,
        ]}
      >
        <Image source={item.source} style={styles.avatarImage} />
        {isSelected && (
          <View style={styles.avatarCheckmark}>
            <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
          </View>
        )}
        {isCurrent && !isSelected && (
          <View style={styles.currentBadge}>
            <Text style={styles.currentBadgeText}>Actuel</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.dark} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mes paramètres</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Current Player Info */}
        <View style={styles.playerInfoCard}>
          <View style={styles.currentAvatarContainer}>
            {player?.selected_avatar && PLAYER_AVATARS.find(a => a.id === player.selected_avatar) ? (
              <Image 
                source={PLAYER_AVATARS.find(a => a.id === player.selected_avatar)?.source} 
                style={styles.currentAvatar} 
              />
            ) : (
              <View style={styles.noAvatarPlaceholder}>
                <Ionicons name="person" size={40} color={COLORS.textSecondary} />
              </View>
            )}
          </View>
          <Text style={styles.playerName}>{player?.avatar_name}</Text>
          <Text style={styles.playerLevel}>Niveau {player?.level}</Text>
        </View>

        {/* Avatar Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Choisis ton avatar</Text>
          <Text style={styles.sectionSubtitle}>Sélectionne l'avatar qui te représente</Text>
          
          <View style={styles.avatarCarouselContainer}>
            <FlatList
              ref={flatListRef}
              data={PLAYER_AVATARS}
              renderItem={renderAvatarItem}
              keyExtractor={(item) => item.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={AVATAR_SIZE + AVATAR_SPACING}
              decelerationRate="fast"
              contentContainerStyle={styles.avatarList}
              onMomentumScrollEnd={handleAvatarScroll}
              initialScrollIndex={currentAvatarIndex >= 0 ? currentAvatarIndex : 0}
              getItemLayout={(data, index) => ({
                length: AVATAR_SIZE + AVATAR_SPACING,
                offset: (AVATAR_SIZE + AVATAR_SPACING) * index,
                index,
              })}
            />
          </View>
          
          {/* Dots indicator */}
          <View style={styles.dotsContainer}>
            {PLAYER_AVATARS.map((_, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => scrollToAvatar(index)}
                style={[
                  styles.dot,
                  index === selectedAvatarIndex && styles.dotActive,
                ]}
              />
            ))}
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[
              styles.saveButton,
              PLAYER_AVATARS[selectedAvatarIndex].id === player?.selected_avatar && styles.saveButtonDisabled
            ]}
            onPress={handleSaveAvatar}
            disabled={isSaving || PLAYER_AVATARS[selectedAvatarIndex].id === player?.selected_avatar}
          >
            {isSaving ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="save" size={20} color={COLORS.white} />
                <Text style={styles.saveButtonText}>Enregistrer</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.dark,
  },
  content: {
    padding: SPACING.md,
  },
  playerInfoCard: {
    backgroundColor: '#202020',
    borderRadius: 16,
    padding: SPACING.lg,
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  currentAvatarContainer: {
    marginBottom: SPACING.md,
  },
  currentAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: COLORS.primary,
  },
  noAvatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#404040',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.primary,
  },
  playerName: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xl,
    color: COLORS.white,
  },
  playerLevel: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.primary,
    marginTop: SPACING.xs,
  },
  section: {
    backgroundColor: '#f5f5f5',
    borderRadius: 16,
    padding: SPACING.md,
  },
  sectionTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.dark,
    textAlign: 'center',
  },
  sectionSubtitle: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
  },
  avatarCarouselContainer: {
    alignItems: 'center',
  },
  avatarList: {
    paddingHorizontal: (SCREEN_WIDTH - AVATAR_SIZE) / 2 - SPACING.md - 16,
  },
  avatarItem: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    marginHorizontal: AVATAR_SPACING / 2,
    borderWidth: 3,
    borderColor: 'transparent',
    overflow: 'hidden',
    backgroundColor: '#e0e0e0',
  },
  avatarItemSelected: {
    borderColor: COLORS.primary,
    transform: [{ scale: 1.1 }],
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: AVATAR_SIZE / 2,
  },
  avatarCheckmark: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: COLORS.white,
    borderRadius: 12,
  },
  currentBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingVertical: 2,
  },
  currentBadgeText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 8,
    color: COLORS.white,
    textAlign: 'center',
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SPACING.md,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ccc',
    marginHorizontal: 4,
  },
  dotActive: {
    backgroundColor: COLORS.primary,
    width: 20,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dark,
    borderRadius: 12,
    paddingVertical: SPACING.md,
    marginTop: SPACING.lg,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: COLORS.white,
    marginLeft: SPACING.sm,
  },
});
