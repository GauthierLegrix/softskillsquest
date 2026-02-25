import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Image,
  Dimensions,
  FlatList,
} from 'react-native';
import { useRouter, Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../../src/store/gameStore';
import { COLORS, SPACING, FONTS } from '../../src/theme/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const AVATAR_SIZE = 120;
const AVATAR_SPACING = 16;

// Player avatars
const PLAYER_AVATARS = [
  { id: 'homme_1', label: 'Hugo', source: require('../../assets/images/player_avatars/homme_1.png') },
  { id: 'homme_2', label: 'Lucas', source: require('../../assets/images/player_avatars/homme_2.png') },
  { id: 'homme_3', label: 'Nathan', source: require('../../assets/images/player_avatars/homme_3.png') },
  { id: 'homme_4', label: 'Léo', source: require('../../assets/images/player_avatars/homme_4.png') },
  { id: 'femme_1', label: 'Emma', source: require('../../assets/images/player_avatars/femme_1.png') },
  { id: 'femme_2', label: 'Chloé', source: require('../../assets/images/player_avatars/femme_2.png') },
  { id: 'femme_3', label: 'Léa', source: require('../../assets/images/player_avatars/femme_3.png') },
  { id: 'femme_4', label: 'Manon', source: require('../../assets/images/player_avatars/femme_4.png') },
];

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useGameStore();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedAvatarIndex, setSelectedAvatarIndex] = useState(0);
  
  const flatListRef = useRef<FlatList>(null);

  const handleRegister = async () => {
    if (!email || !username || !password || !confirmPassword) {
      setError('Veuillez remplir tous les champs');
      return;
    }

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const selectedAvatar = PLAYER_AVATARS[selectedAvatarIndex].id;
      await register(email, password, username, selectedAvatar);
      router.replace('/game');
    } catch (err: any) {
      const message = err.response?.data?.detail || 'Erreur lors de l\'inscription';
      setError(message);
    } finally {
      setIsLoading(false);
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
            <Ionicons name="checkmark-circle" size={28} color={COLORS.success} />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo */}
          <View style={styles.header}>
            <Image
              source={require('../../assets/images/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.title}>Inscription</Text>
            <Text style={styles.subtitle}>Choisis ton avatar et crée ton compte</Text>
          </View>

          {/* Avatar Carousel */}
          <View style={styles.avatarSection}>
            <Text style={styles.avatarSectionTitle}>Ton avatar</Text>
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
            />
            <Text style={styles.avatarName}>{PLAYER_AVATARS[selectedAvatarIndex].label}</Text>
            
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
          </View>

          {/* Register Form */}
          <View style={styles.form}>
            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={20} color={COLORS.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.inputContainer}>
              <Ionicons name="person" size={20} color={COLORS.dark} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Nom d'utilisateur"
                placeholderTextColor={COLORS.textSecondary}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="mail" size={20} color={COLORS.dark} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={COLORS.textSecondary}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed" size={20} color={COLORS.dark} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Mot de passe"
                placeholderTextColor={COLORS.textSecondary}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
              >
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed" size={20} color={COLORS.dark} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Confirmer le mot de passe"
                placeholderTextColor={COLORS.textSecondary}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
              />
            </View>

            <TouchableOpacity
              style={[styles.registerButton, isLoading && styles.registerButtonDisabled]}
              onPress={handleRegister}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Text style={styles.registerButtonText}>S'inscrire</Text>
                  <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
                </>
              )}
            </TouchableOpacity>

            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>Déjà un compte ?</Text>
              <Link href="/(auth)/login" asChild>
                <TouchableOpacity>
                  <Text style={styles.loginLink}>Se connecter</Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.md,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  logo: {
    width: 100,
    height: 100,
  },
  title: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 24,
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
  },
  subtitle: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
    backgroundColor: '#f5f5f5',
    borderRadius: 16,
    paddingVertical: SPACING.md,
  },
  avatarSectionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 16,
    color: COLORS.dark,
    marginBottom: SPACING.md,
  },
  avatarList: {
    paddingHorizontal: (SCREEN_WIDTH - AVATAR_SIZE) / 2 - SPACING.md,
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
    transform: [{ scale: 1.05 }],
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: AVATAR_SIZE / 2,
  },
  avatarCheckmark: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: 14,
  },
  avatarName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 18,
    color: COLORS.dark,
    marginTop: SPACING.md,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SPACING.sm,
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
  form: {
    width: '100%',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(216, 40, 135, 0.1)',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  errorText: {
    fontFamily: 'Montserrat_400Regular',
    color: COLORS.error,
    marginLeft: SPACING.sm,
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 16,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  inputIcon: {
    paddingLeft: SPACING.md,
  },
  input: {
    flex: 1,
    padding: SPACING.md,
    color: COLORS.textPrimary,
    fontSize: FONTS.sizes.md,
    fontFamily: 'Montserrat_400Regular',
  },
  eyeIcon: {
    padding: SPACING.md,
  },
  registerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dark,
    borderRadius: 30,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    marginTop: SPACING.md,
  },
  registerButtonDisabled: {
    opacity: 0.7,
  },
  registerButtonText: {
    fontFamily: 'Montserrat_700Bold',
    color: COLORS.white,
    fontSize: FONTS.sizes.lg,
    marginRight: SPACING.sm,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SPACING.lg,
  },
  loginText: {
    fontFamily: 'Montserrat_400Regular',
    color: COLORS.textSecondary,
  },
  loginLink: {
    fontFamily: 'Montserrat_600SemiBold',
    color: COLORS.dark,
    marginLeft: SPACING.sm,
  },
});
