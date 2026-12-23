import { useCallback, useState, useMemo } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { router, useFocusEffect, useLocalSearchParams } from "expo-router";

import DeliveryAddress from "../components/DeliveryAddress";
import { formatOrderDate, statusColor } from "../components/orderStatus";
import { getAdminOrder, updateOrderStatus } from "../services/orderService";

import type { OrderResponse, OrderStatus } from "../types/order";
import { Text } from "../components/themed";
import { useTheme, type Theme } from "../theme";

// The moves the backend allows from each status (it checks again on its side)
const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  // Unpaid online orders can only be cancelled: payment confirms them
  PENDING_PAYMENT: ["CANCELLED"],
  PAYMENT_FAILED: ["CANCELLED"],
  PLACED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

// One order for the admin: who ordered, what, and buttons to move it along
export default function AdminOrderDetailsScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const { orderId } = useLocalSearchParams<{ orderId: string }>();

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      setOrder(await getAdminOrder(Number(orderId)));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load the order.",
      );
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  function askToChange(next: OrderStatus) {
    if (!order || updating) return;

    Alert.alert(
      "Change status?",
      `Order #${order.orderId}: ${order.status} → ${next}`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: next === "CANCELLED" ? "Cancel order" : "Confirm",
          style: next === "CANCELLED" ? "destructive" : "default",
          onPress: () => changeStatus(next),
        },
      ],
    );
  }

  async function changeStatus(next: OrderStatus) {
    if (!order) return;

    try {
      setUpdating(true);

      setOrder(await updateOrderStatus(order.orderId, next));
    } catch (err) {
      Alert.alert(
        "Cannot change status",
        err instanceof Error ? err.message : "Unable to update the order.",
      );
      load();
    } finally {
      setUpdating(false);
    }
  }

  const nextStatuses = order ? (NEXT_STATUSES[order.status] ?? []) : [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back"
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <Text style={styles.heading}>Order #{orderId}</Text>
      </View>

      {loading && !order ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#00796b" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>

          <Pressable style={styles.primaryButton} onPress={load}>
            <Text style={styles.buttonText}>Try Again</Text>
          </Pressable>
        </View>
      ) : order ? (
        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.label}>Status</Text>
              <Text
                style={[styles.status, { color: statusColor(order.status) }]}
              >
                {order.status}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>Customer</Text>
              <Text style={styles.value}>{order.customerName}</Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>Email</Text>
              <Text style={styles.value}>{order.customerEmail}</Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>Placed on</Text>
              <Text style={styles.value}>
                {formatOrderDate(order.orderDate)}
              </Text>
            </View>
          </View>

          <DeliveryAddress order={order} />

          {order.items.map((item, index) => (
            <View key={`${item.productId}-${index}`} style={styles.item}>
              <View style={styles.row}>
                <Text style={styles.itemName} numberOfLines={2}>
                  {item.productName}
                </Text>
                <Text style={styles.subtotal}>₹{item.subtotal.toFixed(2)}</Text>
              </View>

              <Text style={styles.unit}>
                ₹{item.unitPrice.toFixed(2)} × {item.quantity}
              </Text>
            </View>
          ))}

          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.totalLabel}>Order Total</Text>
              <Text style={styles.totalAmount}>
                ₹{order.totalAmount.toFixed(2)}
              </Text>
            </View>
          </View>

          {nextStatuses.length > 0 && (
            <View style={styles.actions}>
              <Text style={styles.actionsTitle}>Move this order to</Text>

              {nextStatuses.map((next) => (
                <Pressable
                  key={next}
                  style={[
                    styles.statusButton,
                    { borderColor: statusColor(next) },
                    updating && styles.disabled,
                  ]}
                  disabled={updating}
                  onPress={() => askToChange(next)}
                >
                  <Text
                    style={[
                      styles.statusButtonText,
                      { color: statusColor(next) },
                    ]}
                  >
                    {updating ? "Updating..." : next}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>
      ) : null}
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: t.bg,
    },
    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 12,
      paddingTop: 48,
      paddingBottom: 14,
      backgroundColor: t.surface,
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: t.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    backText: {
      fontSize: 28,
      lineHeight: 32,
      color: t.primaryDark,
    },
    heading: {
      fontSize: 22,
      fontWeight: "bold",
      color: t.primaryDark,
    },
    body: {
      padding: 12,
      paddingBottom: 30,
    },
    card: {
      backgroundColor: t.surface,
      padding: 16,
      borderRadius: 12,
      marginVertical: 6,
      elevation: 2,
    },
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      marginVertical: 3,
    },
    label: {
      color: t.textMuted,
    },
    value: {
      color: t.text,
      flexShrink: 1,
      textAlign: "right",
    },
    status: {
      fontWeight: "bold",
    },
    item: {
      backgroundColor: t.surface,
      padding: 14,
      borderRadius: 12,
      marginVertical: 4,
      elevation: 1,
    },
    itemName: {
      flex: 1,
      fontSize: 16,
      fontWeight: "bold",
      color: t.text,
    },
    subtotal: {
      fontWeight: "bold",
      color: t.primaryDark,
    },
    unit: {
      color: t.textMuted,
      marginTop: 2,
    },
    totalLabel: {
      fontSize: 17,
      fontWeight: "bold",
    },
    totalAmount: {
      fontSize: 22,
      fontWeight: "bold",
      color: t.primaryDark,
    },
    actions: {
      marginTop: 12,
    },
    actionsTitle: {
      color: t.textMuted,
      marginBottom: 8,
    },
    statusButton: {
      borderWidth: 1.5,
      paddingVertical: 13,
      borderRadius: 12,
      alignItems: "center",
      marginVertical: 5,
      backgroundColor: t.surface,
    },
    statusButtonText: {
      fontSize: 16,
      fontWeight: "bold",
    },
    disabled: {
      opacity: 0.5,
    },
    error: {
      color: t.danger,
      textAlign: "center",
      marginBottom: 16,
    },
    primaryButton: {
      backgroundColor: t.primary,
      padding: 13,
      borderRadius: 8,
      marginTop: 8,
    },
    buttonText: {
      color: "#ffffff",
      fontWeight: "bold",
    },
  });
