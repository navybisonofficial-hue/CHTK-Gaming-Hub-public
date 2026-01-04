import { ScrollView, View, StyleSheet, Pressable, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { socialLinks } from "@/lib/mockData";
import type { SocialLink } from "../../shared/schema";

const platformColors: Record<string, string> = {
  discord: "#5865F2",
  twitter: "#1DA1F2",
  instagram: "#E4405F",
  youtube: "#FF0000",
  tiktok: "#000000",
  twitch: "#9146FF",
};

function SocialLinkRow({ link }: { link: SocialLink }) {
  const { theme } = useTheme();
  const color = platformColors[link.type] || Colors.dark.primary;

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Linking.openURL(link.url);
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.linkRow,
        { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <View style={[styles.iconContainer, { backgroundColor: color }]}>
        <Feather name={link.icon as any} size={20} color="#fff" />
      </View>
      <View style={styles.linkInfo}>
        <ThemedText style={{ fontWeight: "600" }}>{link.label}</ThemedText>
        <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }} numberOfLines={1}>
          {link.url.replace("https://", "")}
        </ThemedText>
      </View>
      <Feather name="external-link" size={18} color={theme.textSecondary} />
    </Pressable>
  );
}

export default function DiscordScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();

  const discordLink = socialLinks.find((s) => s.type === "discord");

  const handleJoinDiscord = () => {
    if (discordLink) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      Linking.openURL(discordLink.url);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
        gap: Spacing["2xl"],
      }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.discordCard, { backgroundColor: "#5865F2" }]}>
        <View style={styles.discordHeader}>
          <Feather name="message-circle" size={40} color="#fff" />
          <View style={styles.discordInfo}>
            <ThemedText type="h3" style={{ color: "#fff" }}>CHTK Discord</ThemedText>
            <ThemedText style={{ color: "rgba(255,255,255,0.8)", fontSize: 13 }}>
              Join our community of gamers
            </ThemedText>
          </View>
        </View>

        <View style={styles.discordStats}>
          <View style={styles.statItem}>
            <ThemedText type="h4" style={{ color: "#fff" }}>5,000+</ThemedText>
            <ThemedText style={{ color: "rgba(255,255,255,0.7)", fontSize: 11 }}>Members</ThemedText>
          </View>
          <View style={[styles.statDivider, { backgroundColor: "rgba(255,255,255,0.3)" }]} />
          <View style={styles.statItem}>
            <ThemedText type="h4" style={{ color: "#fff" }}>200+</ThemedText>
            <ThemedText style={{ color: "rgba(255,255,255,0.7)", fontSize: 11 }}>Online</ThemedText>
          </View>
          <View style={[styles.statDivider, { backgroundColor: "rgba(255,255,255,0.3)" }]} />
          <View style={styles.statItem}>
            <ThemedText type="h4" style={{ color: "#fff" }}>24/7</ThemedText>
            <ThemedText style={{ color: "rgba(255,255,255,0.7)", fontSize: 11 }}>Active</ThemedText>
          </View>
        </View>

        <Pressable
          onPress={handleJoinDiscord}
          style={({ pressed }) => [
            styles.joinButton,
            { backgroundColor: "#fff", opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Feather name="log-in" size={18} color="#5865F2" />
          <ThemedText style={{ color: "#5865F2", fontWeight: "700" }}>Join Server</ThemedText>
        </Pressable>
      </View>

      <View>
        <ThemedText type="h4" style={styles.sectionTitle}>FOLLOW US EVERYWHERE</ThemedText>
        <View style={styles.linksList}>
          {socialLinks.map((link) => (
            <SocialLinkRow key={link.id} link={link} />
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <ThemedText style={{ color: theme.textSecondary, fontSize: 12, textAlign: "center" }}>
          Stay connected with the CHTK community across all platforms
        </ThemedText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  discordCard: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
    gap: Spacing.xl,
  },
  discordHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.lg,
  },
  discordInfo: {
    flex: 1,
    gap: 2,
  },
  discordStats: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  statItem: {
    alignItems: "center",
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
  },
  joinButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  linksList: {
    gap: Spacing.sm,
  },
  linkRow: {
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
  linkInfo: {
    flex: 1,
    gap: 2,
  },
  footer: {
    paddingTop: Spacing.md,
  },
});
