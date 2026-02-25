import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGameStore } from '../src/store/gameStore';
import { TopDownAvatar } from '../src/components/TopDownAvatar';
import { StatsBar } from '../src/components/StatsBar';
import { StressMeter } from '../src/components/StressMeter';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';

export default function HomeScreen() {
  const router = useRouter();
  const { user, player, loadPlayer, loadNPCs, logout } = useGameStore();
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      await Promise.all([loadPlayer(), loadNPCs()]);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  // No player yet - show character creation
  if (!player) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.noPlayerContainer}>
          <Image
            source={require('../assets/images/logo.png')}
            style={styles.logoSmall}
            resizeMode="contain"
          />
          <Text style={styles.welcomeTitle}>Bienvenue, {user?.username} !</Text>
          <Text style={styles.welcomeText}>
            Crée ton personnage pour commencer l'aventure
          </Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => router.push('/create-character')}
          >
            <Ionicons name="add-circle" size={24} color={COLORS.background} />
            <Text style={styles.createButtonText}>Créer mon personnage</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.primary} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TopDownAvatar color={COLORS.primary} size={56} isPlayer />
            <View style={styles.headerInfo}>
              <Text style={styles.playerName}>{player.avatar_name}</Text>
              <Text style={styles.playerLevel}>Niveau {player.level}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => router.push('/profile')}>
            <Ionicons name="settings" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* XP Bar */}
        <View style={styles.xpContainer}>
          <StatsBar
            label="Expérience"
            value={player.xp}
            maxValue={player.xp_to_next_level}
            color={COLORS.primary}
          />
        </View>

        {/* Quick Stats */}
        <View style={styles.quickStats}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>Jour {player.current_day}</Text>
            <Text style={styles.statLabel}>Chapitre {player.current_chapter}</Text>
          </View>
          <View style={styles.statCard}>
            <StressMeter value={player.stress} compact />
            <Text style={styles.statLabel}>Stress</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{player.badges.length}</Text>
            <Text style={styles.statLabel}>Badges</Text>
          </View>
        </View>

        {/* Main Actions */}
        <View style={styles.actionsContainer}>
          <Text style={styles.sectionTitle}>Actions</Text>
          
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/game')}
          >
            <View style={[styles.actionIcon, { backgroundColor: 'rgba(255, 215, 0, 0.2)' }]}>
              <Ionicons name="business" size={28} color={COLORS.primary} />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Explorer les bureaux</Text>
              <Text style={styles.actionSubtitle}>Déplace-toi et interagis avec les NPCs</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={COLORS.primary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/quests')}
          >
            <View style={[styles.actionIcon, { backgroundColor: 'rgba(255, 152, 0, 0.2)' }]}>
              <Ionicons name="flag" size={28} color={COLORS.warning} />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Quêtes</Text>
              <Text style={styles.actionSubtitle}>Voir toutes les missions disponibles</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/profile')}
          >
            <View style={[styles.actionIcon, { backgroundColor: 'rgba(33, 150, 243, 0.2)' }]}>
              <Ionicons name="stats-chart" size={28} color={COLORS.info} />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Mon Profil</Text>
              <Text style={styles.actionSubtitle}>Stats, talents et relations</Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out" size={20} color={COLORS.error} />
          <Text style={styles.logoutText}>Déconnexion</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.lg,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  noPlayerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  logoSmall: {
    width: 200,
    height: 120,
    marginBottom: SPACING.lg,
  },
  welcomeTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xxl,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  welcomeText: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: SPACING.lg,
  },
  createButtonText: {
    fontFamily: 'Montserrat_600SemiBold',
    color: COLORS.background,
    fontSize: FONTS.sizes.lg,
    marginLeft: SPACING.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerInfo: {
    marginLeft: SPACING.md,
  },
  playerName: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xl,
    color: COLORS.textPrimary,
  },
  playerLevel: {
    fontSize: FONTS.sizes.md,
    color: COLORS.primary,
  },
  xpContainer: {
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 12,
    padding: SPACING.md,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  actionsContainer: {
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.primary,
    marginBottom: SPACING.md,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.backgroundLight,
  },
  actionIcon: {
    width: 50,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  actionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.textPrimary,
  },
  actionSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
  },
  logoutText: {
    color: COLORS.error,
    marginLeft: SPACING.sm,
  },
});
