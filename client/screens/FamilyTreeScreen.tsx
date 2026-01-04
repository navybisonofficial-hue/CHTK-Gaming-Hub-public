import { ScrollView, View, StyleSheet, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { familyMembers } from "@/lib/mockData";
import type { FamilyMember } from "../../shared/schema";

function MemberCard({ member, level }: { member: FamilyMember; level: number }) {
  const { theme } = useTheme();
  const isFounder = level === 0;

  return (
    <View
      style={[
        styles.memberCard,
        {
          backgroundColor: isFounder ? Colors.dark.primary + "20" : theme.backgroundDefault,
          borderColor: isFounder ? Colors.dark.primary : "transparent",
          borderWidth: isFounder ? 2 : 0,
        },
      ]}
    >
      <Image source={{ uri: member.avatarUrl }} style={styles.avatar} />
      <View style={styles.memberInfo}>
        <ThemedText style={{ fontWeight: "700", fontSize: 15 }}>{member.name}</ThemedText>
        <ThemedText style={{ color: Colors.dark.secondary, fontSize: 12, fontWeight: "600" }}>
          {member.role}
        </ThemedText>
        <ThemedText style={{ color: theme.textSecondary, fontSize: 12, marginTop: Spacing.xs }} numberOfLines={2}>
          {member.bio}
        </ThemedText>
      </View>
    </View>
  );
}

function TreeLevel({ members, level }: { members: FamilyMember[]; level: number }) {
  const { theme } = useTheme();

  return (
    <View style={styles.levelContainer}>
      {level > 0 ? (
        <View style={[styles.connector, { backgroundColor: Colors.dark.primary }]} />
      ) : null}
      <View style={styles.levelMembers}>
        {members.map((member) => (
          <MemberCard key={member.id} member={member} level={level} />
        ))}
      </View>
    </View>
  );
}

export default function FamilyTreeScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();

  const getChildren = (parentId: string): FamilyMember[] => {
    return familyMembers.filter((m) => m.parentIds.includes(parentId));
  };

  const rootMembers = familyMembers.filter((m) => m.parentIds.length === 0);
  const level1Members = rootMembers.flatMap((root) => getChildren(root.id));
  const level2Members = level1Members.flatMap((m) => getChildren(m.id));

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
        <ThemedText type="body" style={{ color: theme.textSecondary, textAlign: "center" }}>
          The CHTK organization is built on a foundation of passionate gamers united by a common vision
        </ThemedText>
      </View>

      <View style={styles.treeContainer}>
        <ThemedText type="small" style={[styles.levelLabel, { color: Colors.dark.primary }]}>
          LEADERSHIP
        </ThemedText>
        <TreeLevel members={rootMembers} level={0} />

        {level1Members.length > 0 ? (
          <>
            <ThemedText type="small" style={[styles.levelLabel, { color: Colors.dark.secondary }]}>
              MANAGEMENT
            </ThemedText>
            <TreeLevel members={level1Members} level={1} />
          </>
        ) : null}

        {level2Members.length > 0 ? (
          <>
            <ThemedText type="small" style={[styles.levelLabel, { color: theme.textSecondary }]}>
              TEAM LEADS
            </ThemedText>
            <TreeLevel members={level2Members} level={2} />
          </>
        ) : null}
      </View>

      <View style={styles.footer}>
        <View style={[styles.legendItem]}>
          <View style={[styles.legendDot, { backgroundColor: Colors.dark.primary }]} />
          <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>Founder</ThemedText>
        </View>
        <View style={[styles.legendItem]}>
          <View style={[styles.legendDot, { backgroundColor: Colors.dark.secondary }]} />
          <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>Core Team</ThemedText>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  treeContainer: {
    gap: Spacing.lg,
  },
  levelLabel: {
    letterSpacing: 1,
    fontWeight: "700",
    textAlign: "center",
    marginTop: Spacing.md,
  },
  levelContainer: {
    alignItems: "center",
  },
  connector: {
    width: 2,
    height: 24,
    marginBottom: Spacing.sm,
  },
  levelMembers: {
    width: "100%",
    gap: Spacing.md,
  },
  memberCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  memberInfo: {
    flex: 1,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing.xl,
    paddingTop: Spacing.xl,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
