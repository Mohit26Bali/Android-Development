import { useCallback, useState, useMemo } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { router, useFocusEffect } from "expo-router";

import {
  formatOrderDate,
  statusColor,
  statusLabel,
} from "../components/orderStatus";
import { SessionExpiredError } from "../services/api";
import { getOrders } from "../services/orderService";
import { endSession } from "../services/session";

import type { OrderResponse } from "../types/order";
import { Text } from "../components/themed";
import { useTheme, type Theme } from "../theme";

// The customer's past orders, newest first. Tap one for its details.
export default function OrdersScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      setOrders(await getOrders());
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await endSession();
        return;
      }

      setError(err instanceof Error ? err.message : "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload each time the screen comes into view, so a cancelled order shows its new status
  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders]),
  );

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

        <Text style={styles.heading}>My Orders</Text>
      </View>

      {loading && orders.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#00796b" />
          <Text style={styles.message}>Loading your orders...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>

          <Pressable style={styles.primaryButton} onPress={loadOrders}>
            <Text style={styles.buttonText}>Try Again</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {orders.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>📦</Text>

              <Text style={styles.emptyHeading}>No orders yet</Text>

              <Text style={styles.message}>
                Your orders will appear here after checkout.
              </Text>

              <Pressable
                style={styles.primaryButton}
                onPress={() => router.back()}
              >
                <Text style={styles.buttonText}>Start Shopping</Text>
              </Pressable>
            </View>
          ) : (
            orders.map((order) => (
              <Pressable
                key={order.orderId}
                style={styles.orderCard}
                onPress={() =>
                  router.push({
                    pathname: "/order-details",
                    params: { orderId: String(order.orderId) },
                  } as never)
                }
              >
                <View style={styles.orderHeader}>
                  <Text style={styles.orderId}>Order #{order.orderId}</Text>

                  <Text
                    style={[
                      styles.status,
                      { color: statusColor(order.status) },
                    ]}
                  >
                    {statusLabel(order.status)}
                  </Text>
                </View>

                <Text style={styles.orderDate}>
                  {formatOrderDate(order.orderDate)}
                </Text>

                <View style={styles.divider} />

                {order.items.map((item, index) => (
                  <View
                    key={`${item.productId}-${index}`}
                    style={styles.itemRow}
                  >
                    <Text style={styles.itemName} numberOfLines={2}>
                      {item.productName} × {item.quantity}
                    </Text>

                    <Text style={styles.itemPrice}>
                      ₹{item.subtotal.toFixed(2)}
                    </Text>
                  </View>
                ))}

                <View style={styles.divider} />

                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Order Total</Text>

                  <Text style={styles.totalAmount}>
                    ₹{order.totalAmount.toFixed(2)}
                  </Text>
                </View>

                <Text style={styles.detailsLink}>View Order Details →</Text>
              </Pressable>
            ))
          )}
        </ScrollView>
      )}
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
    scrollContent: {
      paddingBottom: 25,
    },
    message: {
      color: t.textMuted,
      marginTop: 10,
      textAlign: "center",
    },
    error: {
      color: t.danger,
      textAlign: "center",
      marginBottom: 16,
    },
    emptyContainer: {
      alignItems: "center",
      padding: 40,
    },
    emptyIcon: {
      fontSize: 55,
    },
    emptyHeading: {
      fontSize: 21,
      fontWeight: "bold",
      marginTop: 15,
    },
    orderCard: {
      backgroundColor: t.surface,
      marginHorizontal: 12,
      marginVertical: 8,
      padding: 16,
      borderRadius: 10,
      elevation: 2,
    },
    orderHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    orderId: {
      fontSize: 18,
      fontWeight: "bold",
      color: t.primaryDark,
    },
    status: {
      fontWeight: "bold",
      fontSize: 13,
    },
    orderDate: {
      color: t.textMuted,
      marginTop: 8,
    },
    divider: {
      height: 1,
      backgroundColor: t.bg,
      marginVertical: 12,
    },
    itemRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginVertical: 5,
      gap: 12,
    },
    itemName: {
      flex: 1,
      color: t.text,
    },
    itemPrice: {
      fontWeight: "500",
    },
    totalRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    totalLabel: {
      fontSize: 16,
      fontWeight: "bold",
    },
    totalAmount: {
      fontSize: 20,
      fontWeight: "bold",
      color: t.primaryDark,
    },
    detailsLink: {
      color: t.primaryDark,
      fontWeight: "bold",
      marginTop: 14,
      textAlign: "right",
    },
    primaryButton: {
      backgroundColor: t.primary,
      padding: 13,
      borderRadius: 8,
      marginTop: 20,
    },
    buttonText: {
      color: "#ffffff",
      fontWeight: "bold",
    },
  });
