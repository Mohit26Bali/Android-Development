import { useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { SessionExpiredError } from "../services/api";
import { addCartItem } from "../services/cartService";
import type { ChatOrder, ChatProduct } from "../services/chatService";
import { tapFeedback } from "../services/feedback";
import { endSession } from "../services/session";
import { useTheme, type Theme } from "../theme";
import type { OrderStatus } from "../types/order";
import Icon from "./Icon";
import { formatOrderDate, statusColor, statusLabel } from "./orderStatus";
import StockBadge from "./StockBadge";

// A product the assistant found: picture, price, stock and an Add button
export function ChatProductCard({
  product,
  onAdded,
}: {
  product: ChatProduct;
  onAdded?: () => void; // called after it was added to the cart
}) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const [state, setState] = useState<"idle" | "adding" | "added" | "error">(
    "idle",
  );

  const outOfStock = product.stockQuantity <= 0;

  async function add() {
    if (state === "adding" || outOfStock) return;
    setState("adding");
    try {
      await addCartItem({ productId: product.id, quantity: 1 });
      tapFeedback();
      setState("added");
      onAdded?.();
      setTimeout(() => setState("idle"), 2000);
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await endSession();
        return;
      }
      setState("error");
      setTimeout(() => setState("idle"), 2500);
    }
  }

  const label = outOfStock
    ? "Unavailable"
    : state === "adding"
      ? "Adding..."
      : state === "added"
        ? "Added ✓"
        : state === "error"
          ? "Failed"
          : "Add to cart";

  return (
    <View style={styles.card}>
      <View style={styles.imageBox}>
        {product.imageUrl ? (
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.image}
            resizeMode="contain"
          />
        ) : (
          <Icon name="box" size={28} color={theme.textMuted} />
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.price}>
          ₹{product.price.toLocaleString("en-IN")}
        </Text>
        <StockBadge quantity={product.stockQuantity} />
      </View>

      <Pressable
        style={[
          styles.addButton,
          (outOfStock || state === "adding") && styles.addDisabled,
          state === "added" && styles.addDone,
        ]}
        disabled={outOfStock || state === "adding"}
        onPress={add}
        accessibilityRole="button"
        accessibilityLabel={
          outOfStock
            ? `${product.name} is unavailable`
            : `Add ${product.name} to cart`
        }
      >
        <Text style={styles.addText}>{label}</Text>
      </Pressable>
    </View>
  );
}

// An order the assistant found. Tap it to open the full order.
export function ChatOrderCard({
  order,
  onPress,
}: {
  order: ChatOrder;
  onPress: (order: ChatOrder) => void;
}) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const color = statusColor(order.status as OrderStatus);

  return (
    <Pressable
      style={styles.orderCard}
      onPress={() => onPress(order)}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.orderId}, ${order.status}, ${order.total} rupees, ${order.itemCount} items. Opens the order.`}
    >
      <View style={styles.orderIcon}>
        <Icon name="box" size={22} color={theme.primary} />
      </View>

      <View style={styles.body}>
        <Text style={styles.name}>Order #{order.orderId}</Text>
        <Text style={styles.orderMeta}>
          {formatOrderDate(order.date).split(",")[0]} · {order.itemCount}{" "}
          {order.itemCount === 1 ? "item" : "items"}
        </Text>
        <Text style={styles.price}>₹{order.total.toLocaleString("en-IN")}</Text>
      </View>

      <View style={[styles.pill, { backgroundColor: color }]}>
        <Text style={styles.pillText}>
          {statusLabel(order.status as OrderStatus)}
        </Text>
      </View>
    </Pressable>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: t.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: t.border,
      padding: 10,
      marginTop: 8,
    },
    imageBox: {
      width: 68,
      height: 68,
      borderRadius: 10,
      backgroundColor: "#ffffff",
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    image: { width: "100%", height: "100%" },
    body: { flex: 1, gap: 4 },
    name: { fontSize: 14, fontWeight: "700", color: t.text },
    price: { fontSize: 15, fontWeight: "800", color: t.primaryDark },
    addButton: {
      backgroundColor: t.primary,
      borderRadius: 10,
      paddingHorizontal: 12,
      minHeight: 44,
      justifyContent: "center",
    },
    addDisabled: { backgroundColor: "#9e9e9e" },
    addDone: { backgroundColor: t.success },
    addText: { color: "#ffffff", fontWeight: "bold", fontSize: 12 },
    orderCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: t.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: t.border,
      padding: 12,
      marginTop: 8,
    },
    orderIcon: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: t.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    orderMeta: { fontSize: 12, color: t.textMuted },
    pill: { borderRadius: 10, paddingHorizontal: 9, paddingVertical: 4 },
    pillText: { color: "#ffffff", fontSize: 10, fontWeight: "800" },
  });
