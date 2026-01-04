import { FlatList, View, StyleSheet, Pressable, Image, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { creators } from "@/lib/mockData";
import type { Creator } from "../../shared/schema";

function CreatorCard({ creator }: { creator: Creator }) {
  const { theme } = useTheme();

  const handlePress = () => {
    if (creator.socialLinks.length > 0) {
      Linking.openURL(creator.socialLinks[0].url);
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.creatorCard,
        { backgroundColor: theme.backgroundDefault, opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <View style={styles.avatarContainer}>
        <Image source={{ uri: creator.avatarUrl }} style={styles.avatar} />
        {creator.isLive ? (
          <View style={[styles.liveRing, { borderColor: Colors.dark.live }]} />
        ) : null}
        {creator.isLive ? (
          <View style={[styles.liveBadge, { backgroundColor: Colors.dark.live }]}>
            <ThemedText style={styles.liveText}>LIVE</ThemedText>
          </View>
        ) : null}
      </View>

      <View style={styles.creatorInfo}>
        <ThemedText type="h4" numberOfLines={1}>{creator.name}</ThemedText>
        <ThemedText style={{ color: Colors.dark.secondary, fontSize: 13 }}>{creator.handle}</ThemedText>
        <ThemedText style={{ color: theme.textSecondary, fontSize: 13, marginTop: Spacing.xs }} numberOfLines={2}>
          {creator.bio}
        </ThemedText>
        <View style={styles.categories}>
          {creator.categories.slice(0, 2).map((cat) => (
            <View key={cat} style={[styles.categoryTag, { backgroundColor: theme.backgroundSecondary }]}>
              <ThemedText style={styles.categoryText}>{cat}</ThemedText>
            </View>
          ))}
        </View>
      </View>

      <Feather name="chevron-right" size={20} color={theme.textSecondary} />
    </Pressable>
  );
}

export default function CreatorsScreen() {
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
      data={creators}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <CreatorCard creator={item} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            Meet the CHTK family of content creators
          </ThemedText>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: Spacing.md,
  },
  creatorCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  avatarContainer: {
    position: "relative",
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  liveRing: {
    position: "absolute",
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderRadius: 35,
    borderWidth: 3,
  },
  liveBadge: {
    position: "absolute",
    bottom: -4,
    left: "50%",
    marginLeft: -16,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  liveText: {
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  creatorInfo: {
    flex: 1,
  },
  categories: {
    flexDirection: "row",
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  categoryTag: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: "500",
  },
});
