import { StyleSheet, View } from "react-native";

import type { OrderResponse } from "../types/order";
import { useMemo } from "react";
import { Text } from "./themed";
import { useTheme, type Theme } from "../theme";

// The delivery address an order was placed with, shown on the customer's and the
// admin's order details. It is the copy saved inside the order when it was placed,
// not the customer's current saved address, so editing or deleting a saved address
// later never changes an order that already exists.
export default function DeliveryAddress({ order }: { order: OrderResponse }) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  // Orders placed before addresses existed have none of these
  const hasDeliveryAddress =
    order.recipientName || order.deliveryAddressLine1 || order.deliveryCity;

  return (
    <View style={styles.card}>
      <Text style={styles.sectionHeading}>Delivery Address</Text>

      {hasDeliveryAddress ? (
        <>
          <View style={styles.addressHeader}>
            <Text style={styles.recipientName}>
              {order.recipientName ?? "Recipient"}
            </Text>

            {order.deliveryAddressType && (
              <Text style={styles.addressType}>
                {order.deliveryAddressType}
              </Text>
            )}
          </View>

          {order.deliveryPhone && (
            <Text style={styles.addressText}>Phone: {order.deliveryPhone}</Text>
          )}

          {order.deliveryAddressLine1 && (
            <Text style={styles.addressText}>{order.deliveryAddressLine1}</Text>
          )}

          {order.deliveryAddressLine2 && (
            <Text style={styles.addressText}>{order.deliveryAddressLine2}</Text>
          )}

          {(order.deliveryCity || order.deliveryState) && (
            <Text style={styles.addressText}>
              {[order.deliveryCity, order.deliveryState]
                .filter(Boolean)
                .join(", ")}
            </Text>
          )}

          {order.deliveryPinCode && (
            <Text style={styles.addressText}>
              PIN Code: {order.deliveryPinCode}
            </Text>
          )}
        </>
      ) : (
        <Text style={styles.message}>
          Delivery address details are not available for this order.
        </Text>
      )}
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: t.surface,
      marginVertical: 6,
      padding: 16,
      borderRadius: 10,
      elevation: 2,
    },
    sectionHeading: {
      fontSize: 19,
      fontWeight: "bold",
      color: t.primaryDark,
      marginBottom: 15,
    },
    addressHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    recipientName: {
      fontSize: 16,
      fontWeight: "bold",
      color: t.text,
    },
    addressType: {
      color: t.primaryDark,
      backgroundColor: t.primarySoft,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 5,
      fontSize: 12,
      fontWeight: "bold",
    },
    addressText: {
      color: t.text,
      fontSize: 14,
      lineHeight: 22,
    },
    message: {
      color: t.textMuted,
      marginTop: 10,
    },
  });
