import { FlatList, View, StyleSheet, Pressable, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { merchProducts } from "@/lib/mockData";
import type { MerchProduct } from "../../shared/schema";

function ProductCard({ product }: { product: MerchProduct }) {
  const { theme } = useTheme();

  const handleAddToCart = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  return (
    <View style={[styles.productCard, { backgroundColor: theme.backgroundDefault }]}>
      <Image source={{ uri: product.imageUrl }} style={styles.productImage} />
      {!product.inStock ? (
        <View style={styles.outOfStockBadge}>
          <ThemedText style={styles.outOfStockText}>Sold Out</ThemedText>
        </View>
      ) : null}
      <View style={styles.productInfo}>
        <ThemedText numberOfLines={1} style={{ fontWeight: "600" }}>{product.name}</ThemedText>
        <ThemedText style={{ color: theme.textSecondary, fontSize: 12 }}>{product.category}</ThemedText>
        <View style={styles.priceRow}>
          <ThemedText style={{ color: Colors.dark.secondary, fontWeight: "700", fontSize: 16 }}>
            ${product.price.toFixed(2)}
          </ThemedText>
          <Pressable
            onPress={handleAddToCart}
            disabled={!product.inStock}
            style={({ pressed }) => [
              styles.addButton,
              {
                backgroundColor: product.inStock ? Colors.dark.primary : theme.backgroundSecondary,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <ThemedText style={{ fontSize: 12, fontWeight: "600" }}>
              {product.inStock ? "Add" : "N/A"}
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const categories = ["All", "Apparel", "Accessories", "Gear", "Collectibles"];

export default function MerchScreen() {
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
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      data={merchProducts}
      keyExtractor={(item) => item.id}
      numColumns={2}
      columnWrapperStyle={styles.row}
      renderItem={({ item }) => <ProductCard product={item} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={categories}
            keyExtractor={(item) => item}
            contentContainerStyle={styles.categoryList}
            renderItem={({ item, index }) => (
              <Pressable
                style={({ pressed }) => [
                  styles.categoryButton,
                  {
                    backgroundColor: index === 0 ? Colors.dark.primary : theme.backgroundDefault,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <ThemedText style={{ fontSize: 13, fontWeight: index === 0 ? "600" : "400" }}>
                  {item}
                </ThemedText>
              </Pressable>
            )}
          />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: Spacing.lg,
  },
  categoryList: {
    gap: Spacing.sm,
  },
  categoryButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  row: {
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  productCard: {
    width: "48%",
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  productImage: {
    width: "100%",
    aspectRatio: 1,
  },
  outOfStockBadge: {
    position: "absolute",
    top: Spacing.sm,
    right: Spacing.sm,
    backgroundColor: "rgba(0,0,0,0.7)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  outOfStockText: {
    fontSize: 10,
    fontWeight: "600",
  },
  productInfo: {
    padding: Spacing.md,
    gap: 2,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.sm,
  },
  addButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
});
