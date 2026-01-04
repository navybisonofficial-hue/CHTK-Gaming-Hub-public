import { ScrollView, View, StyleSheet, Pressable, Image, Linking } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { partners } from "@/lib/mockData";
import type { Partner } from "../../shared/schema";

function PartnerCard({ partner }: { partner: Partner }) {
  const { theme } = useTheme();

  const handleVisit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Linking.openURL(partner.websiteUrl);
  };

  return (
    <View style={[styles.partnerCard, { backgroundColor: theme.backgroundDefault }]}>
      <View style={styles.partnerHeader}>
        <Image source={{ uri: partner.logoUrl }} style={styles.partnerLogo} />
        <View style={styles.partnerTitleArea}>
          <ThemedText type="h4">{partner.name}</ThemedText>
          {partner.perk ? (
            <View style={[styles.perkBadge, { backgroundColor: Colors.dark.primary + "30" }]}>
              <Feather name="gift" size={12} color={Colors.dark.primary} />
              <ThemedText style={{ color: Colors.dark.primary, fontSize: 11, fontWeight: "600" }}>
                {partner.perk}
              </ThemedText>
            </View>
          ) : null}
        </View>
      </View>

      <ThemedText style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
        {partner.description}
      </ThemedText>

      <Pressable
        onPress={handleVisit}
        style={({ pressed }) => [
          styles.visitButton,
          { backgroundColor: Colors.dark.primary, opacity: pressed ? 0.8 : 1 },
        ]}
      >
        <Feather name="external-link" size={16} color="#fff" />
        <ThemedText style={{ fontWeight: "600" }}>Visit Website</ThemedText>
      </Pressable>
    </View>
  );
}

export default function PartnersScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.backgroundRoot }}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
        gap: Spacing.lg,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <ThemedText type="body" style={{ color: theme.textSecondary }}>
          We are proud to partner with these amazing brands who support our gaming community
        </ThemedText>
      </View>

      {partners.map((partner) => (
        <PartnerCard key={partner.id} partner={partner} />
      ))}

      <View style={styles.footer}>
        <ThemedText style={{ color: theme.textSecondary, fontSize: 12, textAlign: "center" }}>
          Interested in partnering with CHTK?
        </ThemedText>
        <Pressable
          onPress={() => Linking.openURL("mailto:partners@chtk.gg")}
          style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}
        >
          <ThemedText style={{ color: Colors.dark.secondary, fontSize: 12, textAlign: "center" }}>
            Contact us at partners@chtk.gg
          </ThemedText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: Spacing.sm,
  },
  partnerCard: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.lg,
  },
  partnerHeader: {
    flexDirection: "row",
    gap: Spacing.lg,
    alignItems: "center",
  },
  partnerLogo: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.sm,
  },
  partnerTitleArea: {
    flex: 1,
    gap: Spacing.sm,
  },
  perkBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  visitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    marginTop: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  footer: {
    gap: Spacing.xs,
    paddingTop: Spacing.lg,
  },
});
