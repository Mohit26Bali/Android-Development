import { useMemo } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { useTheme, type Theme } from "../theme";
import type { Product } from "../types/product";
import Icon from "./Icon";
import Skeleton from "./Skeleton";
import StockBadge from "./StockBadge";

type Props = {
  product: Product;
  onPress: (product: Product) => void; // open the details sheet
  onAddToCart: (product: Product) => void;
  showAddToCart?: boolean; // false for admins
  onEdit?: (product: Product) => void;
  onDelete?: (product: Product) => void;
};

// A compact card for the 2-column product grid
export default function ProductGridCard({
  product,
  onPress,
  onAddToCart,
  showAddToCart = true,
  onEdit,
  onDelete,
}: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const outOfStock = product.stockQuantity <= 0;

  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => onPress(product)}
        accessibilityRole="button"
        accessibilityLabel={`${product.name}, ${product.category}, ${product.price} rupees, ${outOfStock ? "out of stock" : "in stock"}. Opens details.`}
      >
        <View style={styles.imageBox}>
          {product.imageUrl ? (
            <Image
              style={styles.image}
              source={{ uri: product.imageUrl }}
              resizeMode="contain"
            />
          ) : (
            <Icon name="box" size={40} color={theme.textMuted} />
          )}
        </View>

        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.category} numberOfLines={1}>
          {product.category}
        </Text>
        <Text style={styles.price}>
          ₹{product.price.toLocaleString("en-IN")}
        </Text>
        <StockBadge quantity={product.stockQuantity} />
      </Pressable>

      {showAddToCart && (
        <Pressable
          style={[styles.addButton, outOfStock && styles.addDisabled]}
          disabled={outOfStock}
          onPress={() => onAddToCart(product)}
          accessibilityRole="button"
          accessibilityLabel={
            outOfStock
              ? `${product.name} is unavailable`
              : `Add ${product.name} to cart`
          }
          accessibilityState={{ disabled: outOfStock }}
        >
          <Icon name="plus" size={16} color="#ffffff" />
          <Text style={styles.addText}>
            {outOfStock ? "Unavailable" : "Add"}
          </Text>
        </Pressable>
      )}

      {(onEdit || onDelete) && (
        <View style={styles.adminRow}>
          {onEdit && (
            <Pressable
              style={styles.editButton}
              onPress={() => onEdit(product)}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${product.name}`}
            >
              <Text style={styles.editText}>Edit</Text>
            </Pressable>
          )}
          {onDelete && (
            <Pressable
              style={styles.deleteButton}
              onPress={() => onDelete(product)}
              accessibilityRole="button"
              accessibilityLabel={`Delete ${product.name}`}
            >
              <Text style={styles.deleteText}>Delete</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

// The same card shape, grey and pulsing, shown while products load
export function ProductGridSkeleton() {
  const theme = useTheme();
  return (
    <View
      style={[
        skeletonStyles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <Skeleton style={skeletonStyles.image} />
      <Skeleton style={skeletonStyles.line} />
      <Skeleton style={[skeletonStyles.line, { width: "60%" }]} />
      <Skeleton style={[skeletonStyles.line, { width: "40%", height: 16 }]} />
    </View>
  );
}

const skeletonStyles = StyleSheet.create({
  card: { flex: 1, margin: 6, padding: 10, borderRadius: 14, borderWidth: 1 },
  image: { height: 120, borderRadius: 10, marginBottom: 10 },
  line: { height: 12, marginTop: 8 },
});

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    card: {
      flex: 1,
      margin: 6,
      padding: 10,
      borderRadius: 14,
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.border,
    },
    imageBox: {
      height: 120,
      borderRadius: 10,
      backgroundColor: "#ffffff",
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      marginBottom: 8,
    },
    image: { width: "100%", height: "100%" },
    name: { fontSize: 14, fontWeight: "700", color: t.text, minHeight: 36 },
    category: { fontSize: 11, color: t.textMuted, marginTop: 2 },
    price: {
      fontSize: 17,
      fontWeight: "800",
      color: t.primaryDark,
      marginVertical: 6,
    },
    addButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      backgroundColor: t.primary,
      borderRadius: 10,
      paddingVertical: 9,
      marginTop: 10,
    },
    addDisabled: { backgroundColor: "#9e9e9e" },
    addText: { color: "#ffffff", fontWeight: "bold", fontSize: 13 },
    adminRow: { flexDirection: "row", gap: 8, marginTop: 10 },
    editButton: {
      flex: 1,
      borderWidth: 1.5,
      borderColor: t.primary,
      borderRadius: 8,
      paddingVertical: 12,
      alignItems: "center",
    },
    editText: { color: t.primaryDark, fontWeight: "bold", fontSize: 12 },
    deleteButton: {
      flex: 1,
      borderWidth: 1.5,
      borderColor: t.danger,
      borderRadius: 8,
      paddingVertical: 7,
      alignItems: "center",
    },
    deleteText: { color: t.danger, fontWeight: "bold", fontSize: 12 },
  });
