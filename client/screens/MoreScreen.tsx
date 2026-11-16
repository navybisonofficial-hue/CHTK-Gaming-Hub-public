import { ScrollView, View, StyleSheet, Pressable, Linking } from "react-native";
import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { useAuth, useUser } from "@clerk/expo";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { socialLinks } from "@/lib/mockData";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

interface MenuItemProps {
  icon: string;
  label: string;
  subtitle?: string;
  onPress: () => void;
  iconColor?: string;
}

function MenuItem({
  icon,
  label,
  subtitle,
  onPress,
  iconColor,
}: MenuItemProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuItem,
        {
          backgroundColor: theme.backgroundDefault,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: iconColor || Colors.dark.primary },
        ]}
      >
        <Feather name={icon as any} size={20} color="#fff" />
      </View>
      <View style={styles.menuInfo}>
        <ThemedText style={{ fontWeight: "600" }}>{label}</ThemedText>
        {subtitle ? (
          <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      <Feather name="chevron-right" size={20} color={theme.textSecondary} />
    </Pressable>
  );
}

export default function MoreScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { signOut } = useAuth();
  const { user } = useUser();
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const openDiscord = () => {
    const discord = socialLinks.find((s) => s.type === "discord");
    if (discord) {
      Linking.openURL(discord.url);
    }
  };

  const handleSignOut = async () => {
    setSignOutError(null);
    try {
      await signOut();
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Unable to sign out.",
      );
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
        gap: Spacing["2xl"],
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.section}>
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          ACCOUNT
        </ThemedText>
        <View style={styles.menuGroup}>
          <MenuItem
            icon="log-out"
            label="Sign out"
            subtitle={
              user?.primaryEmailAddress?.emailAddress ??
              user?.fullName ??
              "Signed in to CHTK"
            }
            onPress={() => void handleSignOut()}
            iconColor={theme.error}
          />
          {signOutError ? (
            <ThemedText
              accessibilityRole="alert"
              style={{ color: theme.error }}
            >
              {signOutError}
            </ThemedText>
          ) : null}
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          COMMUNITY
        </ThemedText>
        <View style={styles.menuGroup}>
          <MenuItem
            icon="message-circle"
            label="Discord Server"
            subtitle="Join our gaming community"
            onPress={openDiscord}
            iconColor="#5865F2"
          />
          <MenuItem
            icon="share-2"
            label="Social Links"
            subtitle="Follow us everywhere"
            onPress={() => navigation.navigate("Discord")}
            iconColor={Colors.dark.secondary}
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          ORGANIZATION
        </ThemedText>
        <View style={styles.menuGroup}>
          <MenuItem
            icon="award"
            label="Partners"
            subtitle="Our amazing sponsors"
            onPress={() => navigation.navigate("Partners")}
            iconColor={Colors.dark.primary}
          />
          <MenuItem
            icon="users"
            label="Family Tree"
            subtitle="CHTK organization structure"
            onPress={() => navigation.navigate("FamilyTree")}
            iconColor={Colors.dark.live}
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText
          type="small"
          style={[styles.sectionTitle, { color: theme.textSecondary }]}
        >
          APP
        </ThemedText>
        <View style={styles.menuGroup}>
          <MenuItem
            icon="info"
            label="About CHTK"
            subtitle="Version 1.0.0"
            onPress={() => {}}
            iconColor={theme.backgroundSecondary}
          />
        </View>
      </View>

      <View style={styles.footer}>
        <ThemedText
          style={{
            color: theme.textSecondary,
            fontSize: 12,
            textAlign: "center",
          }}
        >
          CheungTzeKeung Family Organization
        </ThemedText>
        <ThemedText
          style={{
            color: theme.textSecondary,
            fontSize: 11,
            textAlign: "center",
          }}
        >
          Built with passion for gaming
        </ThemedText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    letterSpacing: 1,
    fontWeight: "600",
    marginLeft: Spacing.xs,
  },
  menuGroup: {
    gap: Spacing.sm,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  menuInfo: {
    flex: 1,
    gap: 2,
  },
  footer: {
    gap: Spacing.xs,
    paddingTop: Spacing.lg,
  },
});
