import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONTS } from '../src/theme/colors';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Logo */}
      <View style={styles.logoContainer}>
        <Image
          source={require('../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>
      
      {/* Description */}
      <View style={styles.descriptionContainer}>
        <Text style={styles.description}>
          Développe tes compétences relationnelles dans un RPG immersif
        </Text>
        
        {/* Features */}
        <View style={styles.features}>
          <View style={styles.featureItem}>
            <View style={[styles.featureIcon, { backgroundColor: COLORS.blue + '20' }]}>
              <Ionicons name="business" size={24} color={COLORS.blue} />
            </View>
            <Text style={styles.featureText}>Explore un bureau virtuel</Text>
          </View>
          
          <View style={styles.featureItem}>
            <View style={[styles.featureIcon, { backgroundColor: COLORS.green + '20' }]}>
              <Ionicons name="people" size={24} color={COLORS.green} />
            </View>
            <Text style={styles.featureText}>Interagis avec tes collègues</Text>
          </View>
          
          <View style={styles.featureItem}>
            <View style={[styles.featureIcon, { backgroundColor: COLORS.orange + '20' }]}>
              <Ionicons name="trending-up" size={24} color={COLORS.orange} />
            </View>
            <Text style={styles.featureText}>Fais évoluer ta carrière</Text>
          </View>
        </View>
      </View>
      
      {/* Start Button */}
      <TouchableOpacity
        style={styles.startButton}
        onPress={() => router.push('/(auth)/login')}
        activeOpacity={0.8}
      >
        <Text style={styles.startButtonText}>Commencer</Text>
        <Ionicons name="arrow-forward" size={24} color={COLORS.white} />
      </TouchableOpacity>
      
      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Apprends en jouant. Progresse en pratiquant.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  logoContainer: {
    marginTop: SCREEN_HEIGHT * 0.10,
    alignItems: 'center',
  },
  logo: {
    width: 200,
    height: 200,
  },
  descriptionContainer: {
    flex: 1,
    width: '100%',
    marginTop: SPACING.xl,
  },
  description: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: SPACING.xl,
  },
  features: {
    marginTop: SPACING.md,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    paddingHorizontal: SPACING.md,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  featureText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 15,
    color: COLORS.textPrimary,
    flex: 1,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dark,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: 30,
    width: '100%',
    marginBottom: SPACING.lg,
  },
  startButtonText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 18,
    color: COLORS.white,
    marginRight: SPACING.sm,
  },
  footer: {
    marginBottom: SPACING.xl,
  },
  footerText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
