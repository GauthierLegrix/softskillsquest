import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Montserrat_300Light, Montserrat_400Regular, Montserrat_500Medium, Montserrat_600SemiBold, Montserrat_700Bold } from '@expo-google-fonts/montserrat';
import { useGameStore } from '../src/store/gameStore';
import { COLORS } from '../src/theme/colors';

export default function RootLayout() {
  const { isAuthenticated, isLoading, checkAuth } = useGameStore();
  const segments = useSegments();
  const router = useRouter();

  // Load Montserrat fonts
  const [fontsLoaded] = useFonts({
    Montserrat_300Light,
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
  });

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (isLoading || !fontsLoaded) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inWelcome = segments[0] === 'welcome';

    if (!isAuthenticated && !inAuthGroup && !inWelcome) {
      // Redirect to welcome page if not authenticated
      router.replace('/welcome');
    } else if (isAuthenticated && (inAuthGroup || inWelcome)) {
      // Redirect to game if authenticated (directly to game screen)
      router.replace('/game');
    }
  }, [isAuthenticated, isLoading, segments, fontsLoaded]);

  if (isLoading || !fontsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.background },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="welcome" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="home" />
        <Stack.Screen name="create-character" />
        <Stack.Screen 
          name="game" 
          options={{
            contentStyle: { backgroundColor: 'transparent' },
          }}
        />
        <Stack.Screen name="profile" />
        <Stack.Screen name="quest" />
        <Stack.Screen name="quests" />
      </Stack>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
