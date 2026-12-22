import { useMemo } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme, type Theme } from "../theme";
import type { Product } from "../types/product";
import Icon from "./Icon";
import StockBadge from "./StockBadge";

type Props = {
  product: Product | null; // null = closed
  onClose: () => void;
  onAddToCart?: (product: Product) => void; // not given for admins
};

// A sheet that slides up with everything about one product
export default function ProductDetailsSheet({
  product,
  onClose,
  onAddToCart,
}: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={product !== null}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        {product && (
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
            <View style={styles.handle} />

            <Pressable
              style={styles.closeButton}
              onPress={onClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close details"
            >
              <Icon name="close" size={20} color={theme.text} />
            </Pressable>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.imageBox}>
                {product.imageUrl ? (
                  <Image
                    style={styles.image}
                    source={{ uri: product.imageUrl }}
                    resizeMode="contain"
                  />
                ) : (
                  <Icon name="box" size={56} color={theme.textMuted} />
                )}
              </View>

              <Text style={styles.name}>{product.name}</Text>
              <Text style={styles.category}>{product.category}</Text>

              <View style={styles.priceRow}>
                <Text style={styles.price}>
                  ₹{product.price.toLocaleString("en-IN")}
                </Text>
                <StockBadge quantity={product.stockQuantity} />
              </View>

              {product.description !== "" && (
                <Text style={styles.description}>{product.description}</Text>
              )}

              {product.features.length > 0 && (
                <View style={styles.features}>
                  <Text style={styles.featuresTitle}>Features</Text>
                  {product.features.map((feature, index) => (
                    <View key={`${feature}-${index}`} style={styles.featureRow}>
                      <Icon name="check" size={16} color={theme.primary} />
                      <Text style={styles.featureText}>{feature}</Text>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>

            {onAddToCart && (
              <Pressable
                style={[
                  styles.addButton,
                  product.stockQuantity <= 0 && styles.addDisabled,
                ]}
                disabled={product.stockQuantity <= 0}
                onPress={() => onAddToCart(product)}
                accessibilityRole="button"
                accessibilityLabel={`Add ${product.name} to cart`}
              >
                <Icon name="cart" size={18} color="#ffffff" />
                <Text style={styles.addText}>
                  {product.stockQuantity <= 0 ? "Out of stock" : "Add to cart"}
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </Modal>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: t.overlay,
      justifyContent: "flex-end",
    },
    sheet: {
      maxHeight: "88%",
      backgroundColor: t.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: 18,
      paddingTop: 10,
    },
    handle: {
      alignSelf: "center",
      width: 42,
      height: 4,
      borderRadius: 2,
      backgroundColor: t.border,
      marginBottom: 8,
    },
    closeButton: {
      position: "absolute",
      right: 14,
      top: 12,
      zIndex: 2,
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: t.bg,
      alignItems: "center",
      justifyContent: "center",
    },
    imageBox: {
      height: 230,
      borderRadius: 16,
      backgroundColor: "#ffffff",
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      marginTop: 8,
    },
    image: { width: "100%", height: "100%" },
    name: { fontSize: 22, fontWeight: "800", color: t.text, marginTop: 14 },
    category: { fontSize: 13, color: t.textMuted, marginTop: 2 },
    priceRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 12,
    },
    price: { fontSize: 26, fontWeight: "800", color: t.primaryDark },
    description: { fontSize: 15, lineHeight: 22, color: t.text, marginTop: 14 },
    features: {
      backgroundColor: t.bg,
      borderRadius: 12,
      padding: 14,
      marginTop: 14,
    },
    featuresTitle: { fontWeight: "800", color: t.primaryDark, marginBottom: 6 },
    featureRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 5,
    },
    featureText: { flex: 1, color: t.text, fontSize: 14 },
    addButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: t.primary,
      borderRadius: 12,
      paddingVertical: 14,
      marginTop: 12,
    },
    addDisabled: { backgroundColor: "#9e9e9e" },
    addText: { color: "#ffffff", fontWeight: "bold", fontSize: 16 },
  });
