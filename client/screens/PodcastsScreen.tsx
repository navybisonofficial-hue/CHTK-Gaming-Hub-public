import { FlatList, View, StyleSheet, Pressable, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { podcastEpisodes } from "@/lib/mockData";
import type { PodcastEpisode } from "../../shared/schema";

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes} min`;
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function EpisodeCard({ episode, index }: { episode: PodcastEpisode; index: number }) {
  const { theme } = useTheme();

  const handlePlay = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <View style={[styles.episodeCard, { backgroundColor: theme.backgroundDefault }]}>
      <View style={styles.episodeRow}>
        <View style={styles.thumbnailContainer}>
          <Image source={{ uri: episode.thumbnailUrl }} style={styles.thumbnail} />
          <View style={styles.episodeNumber}>
            <ThemedText style={styles.episodeNumberText}>EP{index + 1}</ThemedText>
          </View>
        </View>

        <View style={styles.episodeInfo}>
          <ThemedText numberOfLines={2} style={{ fontWeight: "600", fontSize: 15 }}>
            {episode.title}
          </ThemedText>
          <View style={styles.metaRow}>
            <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
              {formatDate(episode.releaseDate)}
            </ThemedText>
            <View style={[styles.dot, { backgroundColor: theme.textSecondary }]} />
            <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>
              {formatDuration(episode.duration)}
            </ThemedText>
          </View>
        </View>

        <Pressable
          onPress={handlePlay}
          style={({ pressed }) => [
            styles.playButton,
            { backgroundColor: Colors.dark.primary, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Feather name="play" size={18} color="#fff" style={{ marginLeft: 2 }} />
        </Pressable>
      </View>

      <ThemedText style={{ color: theme.textSecondary, fontSize: 13, marginTop: Spacing.sm }} numberOfLines={2}>
        {episode.summary}
      </ThemedText>
    </View>
  );
}

export default function PodcastsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.xl,
        paddingHorizontal: Spacing.lg,
        gap: Spacing.md,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      data={podcastEpisodes}
      keyExtractor={(item) => item.id}
      renderItem={({ item, index }) => <EpisodeCard episode={item} index={index} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.podcastHeader}>
            <Image
              source={{ uri: "https://picsum.photos/seed/podcast/200/200" }}
              style={styles.podcastCover}
            />
            <View style={styles.podcastMeta}>
              <ThemedText type="h3">CHTK Podcast</ThemedText>
              <ThemedText style={{ color: theme.textSecondary, fontSize: 13 }}>
                Gaming stories, tips, and interviews from the CHTK family
              </ThemedText>
              <View style={styles.statsRow}>
                <Feather name="headphones" size={14} color={Colors.dark.secondary} />
                <ThemedText style={{ color: Colors.dark.secondary, fontSize: 12 }}>
                  {podcastEpisodes.length} Episodes
                </ThemedText>
              </View>
            </View>
          </View>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: Spacing.lg,
  },
  podcastHeader: {
    flexDirection: "row",
    gap: Spacing.lg,
    alignItems: "flex-start",
  },
  podcastCover: {
    width: 100,
    height: 100,
    borderRadius: BorderRadius.md,
  },
  podcastMeta: {
    flex: 1,
    gap: Spacing.xs,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  episodeCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  episodeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  thumbnailContainer: {
    position: "relative",
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.sm,
  },
  episodeNumber: {
    position: "absolute",
    bottom: -4,
    left: -4,
    backgroundColor: Colors.dark.primary,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  episodeNumberText: {
    fontSize: 9,
    fontWeight: "700",
  },
  episodeInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
});
