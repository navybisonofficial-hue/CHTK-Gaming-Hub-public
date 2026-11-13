import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";

import { ThemedText } from "@/components/ThemedText";
import { BorderRadius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";

const STAFF_TIME_URL = "https://cheungtzekeungfamilyorg.org/staff-time";

export default function WebsiteClockScreen() {
  const { theme } = useTheme();
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");

  const openStaffTime = async () => {
    setOpening(true);
    setError("");
    try {
      await WebBrowser.openBrowserAsync(STAFF_TIME_URL);
    } catch {
      setError(`Could not open the clock page. Visit ${STAFF_TIME_URL}`);
    } finally {
      setOpening(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      style={{ backgroundColor: theme.backgroundRoot }}
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.backgroundDefault,
            borderColor: theme.backgroundSecondary,
          },
        ]}
      >
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: `${theme.primary}22` },
          ]}
        >
          <Feather name="clock" size={28} color={theme.primary} />
        </View>

        <ThemedText type="h3" style={styles.title}>
          CHTK Connect Time Clock
        </ThemedText>
        <ThemedText style={[styles.description, { color: theme.textSecondary }]}>
          Open the website’s secure Staff Time page to clock in or out. It uses
          the same CHTK Connect sign-in, masks, admin controls, and time records.
        </ThemedText>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open CHTK Connect time clock"
          disabled={opening}
          onPress={() => void openStaffTime()}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: theme.primary, opacity: pressed || opening ? 0.8 : 1 },
          ]}
        >
          {opening ? (
            <ActivityIndicator color={theme.buttonText} />
          ) : (
            <Feather name="external-link" size={18} color={theme.buttonText} />
          )}
          <ThemedText style={[styles.buttonText, { color: theme.buttonText }]}>
            {opening ? "Opening clock…" : "Open CHTK Connect Clock"}
          </ThemedText>
        </Pressable>

        <ThemedText style={[styles.note, { color: theme.textSecondary }]}>
          Sign in to CHTK Connect if prompted. Any records created in the
          app-only clock remain separate and are not copied to the website.
        </ThemedText>

        {error ? (
          <ThemedText accessibilityRole="alert" style={[styles.error, { color: theme.error }]}>
            {error}
          </ThemedText>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: Spacing.xl,
    paddingBottom: Spacing["5xl"],
  },
  card: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 560,
    borderWidth: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing["2xl"],
    gap: Spacing.lg,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    marginTop: Spacing.xs,
  },
  description: {
    lineHeight: 24,
  },
  button: {
    minHeight: Spacing.buttonHeight,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "700",
  },
  note: {
    fontSize: 13,
    lineHeight: 19,
  },
  error: {
    fontSize: 14,
    lineHeight: 20,
  },
});
