import { useCallback, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { router, useFocusEffect, useLocalSearchParams } from "expo-router";

import DeliveryAddress from "../components/DeliveryAddress";
import { formatOrderDate, statusColor } from "../components/orderStatus";
import { SessionExpiredError } from "../services/api";
import { cancelOrder, getOrder } from "../services/orderService";
import { endSession } from "../services/session";

import type { OrderResponse } from "../types/order";

// One order in full. A customer can cancel it while it is still PLACED.
export default function OrderDetailsScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      setOrder(await getOrder(Number(orderId)));
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await endSession();
        return;
      }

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

  function askToCancel() {
    if (!order || cancelling) return;

    Alert.alert(
      "Cancel this order?",
      "The items go back on the shelf and you will not be charged.",
      [
        { text: "Keep order", style: "cancel" },
        { text: "Cancel order", style: "destructive", onPress: confirmCancel },
      ],
    );
  }

  async function confirmCancel() {
    if (!order) return;

    try {
      setCancelling(true);

      setOrder(await cancelOrder(order.orderId));
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await endSession();
        return;
      }

      // For example: the order was confirmed in the meantime
      Alert.alert(
        "Cannot cancel",
        err instanceof Error ? err.message : "Unable to cancel the order.",
      );
      load();
    } finally {
      setCancelling(false);
    }
  }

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

          {order.status === "PLACED" && (
            <Pressable
              style={[styles.cancelButton, cancelling && styles.disabled]}
              disabled={cancelling}
              onPress={askToCancel}
            >
              <Text style={styles.cancelText}>
                {cancelling ? "Cancelling..." : "Cancel Order"}
              </Text>
            </Pressable>
          )}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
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
    backgroundColor: "#ffffff",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#e0f2f1",
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    fontSize: 28,
    lineHeight: 32,
    color: "#00695c",
  },
  heading: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#00695c",
  },
  body: {
    padding: 12,
    paddingBottom: 30,
  },
  card: {
    backgroundColor: "#ffffff",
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
    color: "#777777",
  },
  value: {
    color: "#222222",
  },
  status: {
    fontWeight: "bold",
  },
  item: {
    backgroundColor: "#ffffff",
    padding: 14,
    borderRadius: 12,
    marginVertical: 4,
    elevation: 1,
  },
  itemName: {
    flex: 1,
    fontSize: 16,
    fontWeight: "bold",
    color: "#222222",
  },
  subtotal: {
    fontWeight: "bold",
    color: "#00695c",
  },
  unit: {
    color: "#777777",
    marginTop: 2,
  },
  totalLabel: {
    fontSize: 17,
    fontWeight: "bold",
  },
  totalAmount: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#00695c",
  },
  cancelButton: {
    borderWidth: 1.5,
    borderColor: "#d32f2f",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 16,
  },
  cancelText: {
    color: "#d32f2f",
    fontSize: 16,
    fontWeight: "bold",
  },
  disabled: {
    opacity: 0.5,
  },
  error: {
    color: "#d32f2f",
    textAlign: "center",
    marginBottom: 16,
  },
  primaryButton: {
    backgroundColor: "#00796b",
    padding: 13,
    borderRadius: 8,
    marginTop: 8,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
});
