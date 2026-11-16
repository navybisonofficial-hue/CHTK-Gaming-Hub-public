import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { SignIn as ClerkWebSignIn } from "@clerk/expo/web";
import { useHostedAuth } from "@clerk/expo/hosted-auth";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { BorderRadius, Spacing } from "@/constants/theme";

export default function SignInPanel() {
  const { theme } = useTheme();
  const { startHostedAuth } = useHostedAuth();
  const [isOpening, setIsOpening] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (Platform.OS === "web") {
    return (
      <View style={[styles.webRoot, { backgroundColor: theme.backgroundRoot }]}>
        <ClerkWebSignIn routing="hash" />
      </View>
    );
  }

  const openSignIn = async () => {
    setErrorMessage(null);
    setIsOpening(true);
    try {
      await startHostedAuth({ mode: "sign-in" });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to open sign-in.",
      );
    } finally {
      setIsOpening(false);
    }
  };

  return (
    <View
      style={[styles.nativeRoot, { backgroundColor: theme.backgroundRoot }]}
    >
      <View style={styles.copy}>
        <ThemedText type="h1" style={styles.title}>
          CHTK Gaming
        </ThemedText>
        <ThemedText style={[styles.subtitle, { color: theme.textSecondary }]}>
          Sign in with your CHTK Connect account to continue.
        </ThemedText>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isOpening }}
        disabled={isOpening}
        onPress={openSignIn}
        style={({ pressed }) => [
          styles.signInButton,
          {
            backgroundColor: theme.link,
            opacity: pressed || isOpening ? 0.8 : 1,
          },
        ]}
      >
        {isOpening ? (
          <ActivityIndicator color={theme.buttonText} />
        ) : (
          <ThemedText style={[styles.buttonText, { color: theme.buttonText }]}>
            Sign in
          </ThemedText>
        )}
      </Pressable>

      {errorMessage ? (
        <ThemedText accessibilityRole="alert" style={styles.error}>
          {errorMessage}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  nativeRoot: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing["2xl"],
    gap: Spacing["2xl"],
  },
  copy: {
    alignItems: "center",
    gap: Spacing.sm,
  },
  title: {
    textAlign: "center",
  },
  subtitle: {
    textAlign: "center",
    maxWidth: 360,
  },
  signInButton: {
    minWidth: 220,
    minHeight: Spacing.buttonHeight,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing["2xl"],
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  error: {
    color: "#EF4444",
    textAlign: "center",
    maxWidth: 400,
  },
  webRoot: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing["2xl"],
  },
});
