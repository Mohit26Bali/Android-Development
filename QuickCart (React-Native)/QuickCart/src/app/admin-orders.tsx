import { useCallback, useRef, useState, useMemo } from "react";

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { router, useFocusEffect } from "expo-router";

import { getAllOrders } from "../services/orderService";

import type { OrderResponse, OrderStatus } from "../types/order";
import { Text } from "../components/themed";
import { useTheme, type Theme } from "../theme";

export default function AdminOrdersScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load the orders when the screen opens, and again every time it comes back
  // into view (e.g. from Order Details), so a changed status shows at once.
  // After the first load the refresh is quiet: no full-screen spinner.
  const loadedOnce = useRef(false);

  useFocusEffect(
    useCallback(() => {
      loadOrders(loadedOnce.current);
      loadedOnce.current = true;
    }, []),
  );

  async function loadOrders(isRefresh = false) {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      const data = await getAllOrders();

      setOrders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load orders.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  function getStatusColor(status: OrderStatus) {
    switch (status) {
      case "PENDING_PAYMENT":
        return "#6a1b9a";
      case "PAYMENT_FAILED":
        return "#c62828";
      case "PLACED":
        return "#1565c0";
      case "CONFIRMED":
        return "#00897b";
      case "SHIPPED":
        return "#ef6c00";
      case "DELIVERED":
        return "#2e7d32";
      case "CANCELLED":
        return "#c62828";
      default:
        return "#616161";
    }
  }

  function formatDate(date: string) {
    const parsedDate = new Date(date);

    return Number.isNaN(parsedDate.getTime())
      ? date
      : parsedDate.toLocaleString();
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#00796b" />
        <Text style={styles.message}>Loading all orders...</Text>
      </View>
    );
  }

  if (error && orders.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>

        <Pressable style={styles.primaryButton} onPress={() => loadOrders()}>
          <Text style={styles.buttonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  const totalOrders = orders.length;
  const placedOrders = orders.filter(
    (order) => order.status === "PLACED",
  ).length;
  const completedOrders = orders.filter(
    (order) => order.status === "DELIVERED",
  ).length;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.replace("/products")}>
          <Text style={styles.backLink}>← Back to Products</Text>
        </Pressable>

        <Text style={styles.heading}>Admin Order Management</Text>

        <Pressable
          style={styles.refreshButton}
          disabled={refreshing}
          onPress={() => loadOrders(true)}
        >
          {refreshing ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>Refresh Orders ↻</Text>
          )}
        </Pressable>
      </View>

      {error ? <Text style={styles.refreshError}>{error}</Text> : null}

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Dashboard Summary */}
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{totalOrders}</Text>
            <Text style={styles.summaryLabel}>Total Orders</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{placedOrders}</Text>
            <Text style={styles.summaryLabel}>New Orders</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{completedOrders}</Text>
            <Text style={styles.summaryLabel}>Delivered</Text>
          </View>
        </View>

        <Text style={styles.sectionHeading}>All Customer Orders</Text>

        {orders.length === 0 ? (
          <Text style={styles.emptyMessage}>No orders found.</Text>
        ) : (
          orders.map((order) => (
            <Pressable
              key={order.orderId}
              style={styles.orderCard}
              onPress={() =>
                router.push({
                  pathname: "/admin-order-details",
                  params: { orderId: String(order.orderId) },
                } as never)
              }
            >
              <View style={styles.orderHeader}>
                <Text style={styles.orderId}>Order #{order.orderId}</Text>

                <Text
                  style={[
                    styles.status,
                    { color: getStatusColor(order.status) },
                  ]}
                >
                  {order.status}
                </Text>
              </View>

              <Text style={styles.date}>{formatDate(order.orderDate)}</Text>

              <View style={styles.divider} />

              <View style={styles.orderInfo}>
                <Text style={styles.label}>Products</Text>
                <Text style={styles.value}>{order.items.length}</Text>
              </View>

              <View style={styles.orderInfo}>
                <Text style={styles.label}>Total Quantity</Text>
                <Text style={styles.value}>
                  {order.items.reduce(
                    (total, item) => total + item.quantity,
                    0,
                  )}
                </Text>
              </View>

              <View style={styles.orderInfo}>
                <Text style={styles.label}>Order Amount</Text>
                <Text style={styles.totalAmount}>
                  ₹{order.totalAmount.toFixed(2)}
                </Text>
              </View>

              <Text style={styles.detailsLink}>Manage Order →</Text>
            </Pressable>
          ))
        )}
      </ScrollView>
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
      backgroundColor: t.surface,
      padding: 16,
    },
    backLink: {
      color: t.primaryDark,
      fontSize: 15,
      marginBottom: 12,
    },
    heading: {
      fontSize: 23,
      fontWeight: "bold",
      color: t.primaryDark,
    },
    refreshButton: {
      backgroundColor: t.primary,
      padding: 10,
      borderRadius: 6,
      alignSelf: "flex-start",
      marginTop: 12,
    },
    scrollContent: {
      paddingBottom: 25,
    },
    summaryContainer: {
      flexDirection: "row",
      margin: 8,
      gap: 8,
    },
    summaryCard: {
      flex: 1,
      backgroundColor: t.surface,
      padding: 12,
      borderRadius: 8,
      alignItems: "center",
      elevation: 2,
    },
    summaryNumber: {
      fontSize: 25,
      fontWeight: "bold",
      color: t.primaryDark,
    },
    summaryLabel: {
      fontSize: 11,
      color: t.textMuted,
      textAlign: "center",
      marginTop: 5,
    },
    sectionHeading: {
      fontSize: 19,
      fontWeight: "bold",
      margin: 12,
    },
    orderCard: {
      backgroundColor: t.surface,
      marginHorizontal: 12,
      marginVertical: 7,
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
    date: {
      color: t.textMuted,
      marginTop: 8,
    },
    divider: {
      height: 1,
      backgroundColor: t.bg,
      marginVertical: 12,
    },
    orderInfo: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginVertical: 5,
    },
    label: {
      color: t.textMuted,
    },
    value: {
      fontWeight: "bold",
    },
    totalAmount: {
      fontSize: 17,
      fontWeight: "bold",
      color: t.primaryDark,
    },
    detailsLink: {
      color: t.primaryDark,
      fontWeight: "bold",
      textAlign: "right",
      marginTop: 12,
    },
    message: {
      marginTop: 10,
      color: t.textMuted,
    },
    error: {
      color: t.danger,
      marginBottom: 15,
      textAlign: "center",
    },
    refreshError: {
      color: t.danger,
      padding: 10,
    },
    emptyMessage: {
      textAlign: "center",
      padding: 30,
      color: t.textMuted,
    },
    primaryButton: {
      backgroundColor: t.primary,
      padding: 13,
      borderRadius: 8,
    },
    buttonText: {
      color: "#ffffff",
      fontWeight: "bold",
    },
  });
