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
          Un serious game pour développer tes soft skills
        </Text>
        
        {/* Features */}
        <View style={styles.features}>
          <View style={styles.featureItem}>
            <View style={[styles.featureIcon, { backgroundColor: COLORS.blue + '20' }]}>
              <Ionicons name="flag" size={22} color={COLORS.blue} />
            </View>
            <Text style={styles.featureText}>Fais face à des quêtes et défis</Text>
          </View>
          
          <View style={styles.featureItem}>
            <View style={[styles.featureIcon, { backgroundColor: COLORS.green + '20' }]}>
              <Ionicons name="trophy" size={22} color={COLORS.green} />
            </View>
            <Text style={styles.featureText}>Fais évoluer ta carrière</Text>
          </View>
          
          <View style={styles.featureItem}>
            <View style={[styles.featureIcon, { backgroundColor: COLORS.orange + '20' }]}>
              <Ionicons name="sparkles" size={22} color={COLORS.orange} />
            </View>
            <Text style={styles.featureText}>Améliore tes compétences pro</Text>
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
          Progresser et se former en jouant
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
    width: 120,
    height: 120,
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
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  featureText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: 13,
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
