import React, { useState } from 'react';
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
  Modal,
  FlatList,
} from 'react-native';
import { useRouter, Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../../src/store/gameStore';
import { COLORS, SPACING, FONTS } from '../../src/theme/colors';

const SECTORS = [
  'Finance & Stratégie',
  'Technologie & Innovation',
  'Industrie & Production',
  'Commerce & Distribution',
  'Médias & Communication',
  'Conseil & Services professionnels',
  'Santé & Recherche',
  'Logistique & Transport',
  'Énergie & Environnement',
  'Luxe & Création',
];

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useGameStore();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedRole, setSelectedRole] = useState<'collaborateur' | 'rh'>('collaborateur');
  const [selectedSector, setSelectedSector] = useState('');
  const [showSectorModal, setShowSectorModal] = useState(false);

  const handleRegister = async () => {
    if (!email || !username || !password) {
      setError('Veuillez remplir tous les champs');
      return;
    }

    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await register(email, password, username, selectedRole);
      // Redirect based on role
      if (selectedRole === 'rh') {
        router.replace('/rh-dashboard');
      } else {
        router.replace('/quiz');
      }
    } catch (err: any) {
      const message = err.response?.data?.detail || 'Erreur lors de l\'inscription';
      setError(message);
    } finally {
      setIsLoading(false);
    }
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
            <Text style={styles.subtitle}>Commence l'aventure</Text>
          </View>

          {/* Role Selection */}
          <View style={styles.roleSection}>
            <View style={styles.roleButtons}>
              <TouchableOpacity
                style={[
                  styles.roleButton,
                  selectedRole === 'collaborateur' && styles.roleButtonActive
                ]}
                onPress={() => setSelectedRole('collaborateur')}
              >
                <Text style={[
                  styles.roleButtonText,
                  selectedRole === 'collaborateur' && styles.roleButtonTextActive
                ]}>Collaborateur</Text>
                <Text style={[
                  styles.roleDescription,
                  selectedRole === 'collaborateur' && styles.roleDescriptionActive
                ]}>Jouer et progresser</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[
                  styles.roleButton,
                  selectedRole === 'rh' && styles.roleButtonActive
                ]}
                onPress={() => setSelectedRole('rh')}
              >
                <Text style={[
                  styles.roleButtonText,
                  selectedRole === 'rh' && styles.roleButtonTextActive
                ]}>Responsable RH</Text>
                <Text style={[
                  styles.roleDescription,
                  selectedRole === 'rh' && styles.roleDescriptionActive
                ]}>Suivre mes équipes</Text>
              </TouchableOpacity>
            </View>
            
            {/* Sector Dropdown */}
            <TouchableOpacity 
              style={styles.sectorDropdown}
              onPress={() => setShowSectorModal(true)}
            >
              <Text style={[
                styles.sectorDropdownText,
                !selectedSector && styles.sectorDropdownPlaceholder
              ]}>
                {selectedSector || "Quel secteur d'entreprise ?"}
              </Text>
              <Ionicons name="chevron-down" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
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
      
      {/* Sector Selection Modal */}
      <Modal
        visible={showSectorModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSectorModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Secteur d'entreprise</Text>
              <TouchableOpacity onPress={() => setShowSectorModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.dark} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={SECTORS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.sectorItem,
                    selectedSector === item && styles.sectorItemActive
                  ]}
                  onPress={() => {
                    setSelectedSector(item);
                    setShowSectorModal(false);
                  }}
                >
                  <Text style={[
                    styles.sectorItemText,
                    selectedSector === item && styles.sectorItemTextActive
                  ]}>{item}</Text>
                  {selectedSector === item && (
                    <Ionicons name="checkmark" size={20} color={COLORS.primary} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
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
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  logo: {
    width: 120,
    height: 120,
  },
  title: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 28,
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
  },
  subtitle: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    textAlign: 'center',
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
    fontSize: FONTS.sizes.lg,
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
    marginTop: SPACING.xl,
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
  roleSection: {
    marginBottom: SPACING.lg,
  },
  roleButtons: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  roleButton: {
    flex: 1,
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 16,
    padding: SPACING.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  roleButtonActive: {
    backgroundColor: COLORS.dark,
    borderColor: COLORS.dark,
  },
  roleButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: COLORS.dark,
  },
  roleButtonTextActive: {
    color: COLORS.white,
  },
  roleDescription: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  roleDescriptionActive: {
    color: 'rgba(255,255,255,0.7)',
  },
  sectorDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 16,
    padding: SPACING.md,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  sectorDropdownText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: FONTS.sizes.md,
    color: COLORS.textPrimary,
  },
  sectorDropdownPlaceholder: {
    color: COLORS.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.lg,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.dark,
  },
  sectorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectorItemActive: {
    backgroundColor: 'rgba(255, 107, 0, 0.08)',
    marginHorizontal: -SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  sectorItemText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
  },
  sectorItemTextActive: {
    color: COLORS.primary,
    fontFamily: 'Montserrat_600SemiBold',
  },
});
