import { ScrollView, View, StyleSheet, Pressable, Image, Linking } from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { liveStreams, socialLinks } from "@/lib/mockData";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import type { LiveStream } from "../../shared/schema";

function FeaturedStreamCard({ stream }: { stream: LiveStream }) {
  const { theme } = useTheme();

  const handlePress = () => {
    Linking.openURL(stream.streamUrl);
  };

  return (
    <Pressable onPress={handlePress} style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }]}>
      <View style={styles.featuredCard}>
        <Image source={{ uri: stream.thumbnailUrl }} style={styles.featuredImage} />
        <View style={styles.featuredOverlay}>
          <View style={styles.liveContainer}>
            <View style={[styles.liveBadge, { backgroundColor: Colors.dark.live }]}>
              <ThemedText style={styles.liveText}>LIVE</ThemedText>
            </View>
            {stream.viewerCount ? (
              <View style={[styles.viewerBadge, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
                <Feather name="eye" size={12} color="#fff" />
                <ThemedText style={styles.viewerText}>{stream.viewerCount.toLocaleString()}</ThemedText>
              </View>
            ) : null}
          </View>
          <View style={styles.featuredInfo}>
            <ThemedText type="h4" numberOfLines={2}>{stream.title}</ThemedText>
            <ThemedText style={{ color: theme.textSecondary }}>{stream.hostName}</ThemedText>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function StreamCard({ stream }: { stream: LiveStream }) {
  const { theme } = useTheme();
  const isLive = stream.status === "live";

  const handlePress = () => {
    Linking.openURL(stream.streamUrl);
  };

  return (
    <Pressable onPress={handlePress} style={({ pressed }) => [styles.streamCard, { opacity: pressed ? 0.9 : 1 }]}>
      <Image source={{ uri: stream.thumbnailUrl }} style={styles.streamImage} />
      {isLive ? (
        <View style={[styles.smallLiveBadge, { backgroundColor: Colors.dark.live }]}>
          <ThemedText style={styles.smallLiveText}>LIVE</ThemedText>
        </View>
      ) : null}
      <ThemedText numberOfLines={1} style={styles.streamTitle}>{stream.title}</ThemedText>
      <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>{stream.hostName}</ThemedText>
    </Pressable>
  );
}

function QuickLinkCard({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.quickLink,
        { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <Feather name={icon as any} size={24} color={Colors.dark.primary} />
      <ThemedText style={styles.quickLinkText}>{label}</ThemedText>
    </Pressable>
  );
}

export default function HomeScreen() {
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const liveNow = liveStreams.filter((s) => s.status === "live");
  const upcoming = liveStreams.filter((s) => s.status === "upcoming");
  const featuredStream = liveNow[0];

  const openDiscord = () => {
    const discord = socialLinks.find((s) => s.type === "discord");
    if (discord) {
      Linking.openURL(discord.url);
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
      {featuredStream ? <FeaturedStreamCard stream={featuredStream} /> : null}

      {liveNow.length > 0 ? (
        <View>
          <View style={styles.sectionHeader}>
            <ThemedText type="h4">LIVE NOW</ThemedText>
            <View style={[styles.liveDot, { backgroundColor: Colors.dark.live }]} />
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalScroll}
          >
            {liveNow.map((stream) => (
              <StreamCard key={stream.id} stream={stream} />
            ))}
          </ScrollView>
        </View>
      ) : null}

      {upcoming.length > 0 ? (
        <View>
          <ThemedText type="h4" style={styles.sectionTitle}>UPCOMING STREAMS</ThemedText>
          <View style={styles.upcomingList}>
            {upcoming.map((stream) => (
              <Card key={stream.id} elevation={1} style={styles.upcomingCard}>
                <View style={styles.upcomingContent}>
                  <Image source={{ uri: stream.thumbnailUrl }} style={styles.upcomingImage} />
                  <View style={styles.upcomingInfo}>
                    <ThemedText numberOfLines={2} style={{ fontWeight: "600" }}>{stream.title}</ThemedText>
                    <ThemedText style={{ color: theme.textSecondary, fontSize: 13 }}>{stream.hostName}</ThemedText>
                    <ThemedText style={{ color: Colors.dark.secondary, fontSize: 12 }}>
                      {new Date(stream.scheduledAt!).toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </ThemedText>
                  </View>
                </View>
              </Card>
            ))}
          </View>
        </View>
      ) : null}

      <View>
        <ThemedText type="h4" style={styles.sectionTitle}>QUICK LINKS</ThemedText>
        <View style={styles.quickLinksGrid}>
          <QuickLinkCard icon="message-circle" label="Discord" onPress={openDiscord} />
          <QuickLinkCard icon="award" label="Partners" onPress={() => navigation.navigate("Partners")} />
          <QuickLinkCard icon="users" label="Family" onPress={() => navigation.navigate("FamilyTree")} />
          <QuickLinkCard icon="share-2" label="Social" onPress={() => navigation.navigate("Discord")} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  featuredCard: {
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
    height: 220,
  },
  featuredImage: {
    width: "100%",
    height: "100%",
  },
  featuredOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "space-between",
    padding: Spacing.lg,
  },
  liveContainer: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  liveBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
  liveText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  viewerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
  viewerText: {
    fontSize: 11,
    fontWeight: "600",
  },
  featuredInfo: {
    gap: Spacing.xs,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  horizontalScroll: {
    gap: Spacing.md,
  },
  streamCard: {
    width: 180,
  },
  streamImage: {
    width: 180,
    height: 100,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  smallLiveBadge: {
    position: "absolute",
    top: Spacing.sm,
    left: Spacing.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  smallLiveText: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  streamTitle: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 2,
  },
  upcomingList: {
    gap: Spacing.md,
  },
  upcomingCard: {
    padding: Spacing.md,
  },
  upcomingContent: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  upcomingImage: {
    width: 80,
    height: 60,
    borderRadius: BorderRadius.xs,
  },
  upcomingInfo: {
    flex: 1,
    gap: 2,
  },
  quickLinksGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  quickLink: {
    width: "47%",
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  quickLinkText: {
    fontWeight: "600",
  },
});
