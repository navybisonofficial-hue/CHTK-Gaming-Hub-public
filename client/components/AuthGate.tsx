import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useAuth } from "@clerk/expo";

import SignInPanel from "@/components/SignInPanel";
import RootStackNavigator from "@/navigation/RootStackNavigator";
import { useTheme } from "@/hooks/useTheme";

export default function AuthGate() {
  const { isLoaded, isSignedIn } = useAuth({ treatPendingAsSignedOut: false });
  const { theme } = useTheme();

  if (!isLoaded) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.backgroundRoot }]}>
        <ActivityIndicator color={theme.link} size="large" />
      </View>
    );
  }

  return isSignedIn ? <RootStackNavigator /> : <SignInPanel />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
