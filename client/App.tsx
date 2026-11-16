import React from "react";
import { StyleSheet, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { ClerkProvider } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";

import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";

import AuthGate from "@/components/AuthGate";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing } from "@/constants/theme";

const clerkPublishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

function MissingClerkConfiguration() {
  const { theme } = useTheme();

  return (
    <View
      style={[styles.setupScreen, { backgroundColor: theme.backgroundRoot }]}
    >
      <ThemedText type="h2" style={styles.setupTitle}>
        Sign-in setup required
      </ThemedText>
      <ThemedText style={[styles.setupMessage, { color: theme.textSecondary }]}>
        Add the Clerk publishable key as EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY, then
        enable the Native API and register this app in the Clerk dashboard.
      </ThemedText>
      <StatusBar style="auto" />
    </View>
  );
}

function AppProviders() {
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <GestureHandlerRootView style={styles.root}>
          <KeyboardProvider>
            <NavigationContainer>
              <AuthGate />
            </NavigationContainer>
            <StatusBar style="auto" />
          </KeyboardProvider>
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      {clerkPublishableKey ? (
        <ClerkProvider
          publishableKey={clerkPublishableKey}
          tokenCache={tokenCache}
        >
          <AppProviders />
        </ClerkProvider>
      ) : (
        <MissingClerkConfiguration />
      )}
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  setupScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing["2xl"],
    gap: Spacing.md,
  },
  setupTitle: {
    textAlign: "center",
  },
  setupMessage: {
    maxWidth: 440,
    textAlign: "center",
  },
});
