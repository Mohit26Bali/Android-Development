import { useCallback, useMemo, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import EmptyState from "../components/EmptyState";
import { SessionExpiredError } from "../services/api";
import { endSession } from "../services/session";
import Icon from "../components/Icon";
import { useTheme, type Theme } from "../theme";

import {
  getCart,
  removeCartItem,
  updateCartItem,
} from "../services/cartService";

import { getProducts } from "../services/productService";
import { getAddresses } from "../services/addressService";
import { cancelOrder, placeOrder } from "../services/orderService";
import { reconcilePayment } from "../services/paymentService";

import type { CartItemResponse, CartResponse } from "../types/cartApi";
import type { Product } from "../types/product";
import type { Address } from "../types/address";

export default function CartScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const insets = useSafeAreaInsets();

  // Add one to reload everything (the Try again button)
  const [reloadKey, setReloadKey] = useState(0);

  const [cart, setCart] = useState<CartResponse | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);

  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(
    null,
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Load cart, products and saved addresses whenever this screen receives focus
  useFocusEffect(
    useCallback(() => {
      // Pressing "Try again" changes reloadKey, which runs this again
      void reloadKey;
      let active = true;

      async function loadData() {
        try {
          setLoading(true);
          setError(null);
          setAddressError(null);

          // Load cart and products first.
          const [cartData, productData] = await Promise.all([
            getCart(),
            getProducts(),
          ]);

          if (!active) return;

          setCart(cartData);
          setProducts(productData);

          // Load addresses separately so an address API problem
          // does not prevent the customer from viewing the cart.
          try {
            const addressData = await getAddresses();

            if (!active) return;

            setAddresses(addressData);

            // Keep the existing selection if it is still valid.
            setSelectedAddressId((currentId) => {
              const currentAddress = addressData.find(
                (address) => address.id === currentId,
              );

              if (currentAddress) {
                return currentAddress.id;
              }

              // Otherwise select the default address, or the first address.
              const defaultAddress = addressData.find(
                (address) => address.defaultAddress,
              );

              return defaultAddress?.id ?? addressData[0]?.id ?? null;
            });
          } catch (err) {
            if (!active) return;

            setAddressError(
              err instanceof Error
                ? err.message
                : "Unable to load saved addresses.",
            );
            setAddresses([]);
            setSelectedAddressId(null);
          }
        } catch (err) {
          if (!active) return;

          // The login ran out: go back to the login screen
          if (err instanceof SessionExpiredError) {
            await endSession();
            return;
          }

          setError(
            err instanceof Error
              ? err.message
              : "Unable to load shopping cart.",
          );
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }

      loadData();

      return () => {
        active = false;
      };
    }, [reloadKey]),
  );

  // Increase quantity
  async function increaseQuantity(item: CartItemResponse) {
    if (actionLoading) return;

    const product = products.find((p) => p.id === item.productId);

    if (product && item.quantity >= product.stockQuantity) {
      Alert.alert(
        "Stock Limit",
        `Only ${product.stockQuantity} units are available.`,
      );
      return;
    }

    try {
      setActionLoading(true);

      const updatedCart = await updateCartItem(item.itemId, {
        quantity: item.quantity + 1,
      });

      setCart(updatedCart);
    } catch (err) {
      Alert.alert(
        "Cart Error",
        err instanceof Error ? err.message : "Unable to update quantity.",
      );
    } finally {
      setActionLoading(false);
    }
  }

  // Decrease quantity
  async function decreaseQuantity(item: CartItemResponse) {
    if (actionLoading) return;

    try {
      setActionLoading(true);

      let updatedCart: CartResponse;

      if (item.quantity <= 1) {
        updatedCart = await removeCartItem(item.itemId);
      } else {
        updatedCart = await updateCartItem(item.itemId, {
          quantity: item.quantity - 1,
        });
      }

      setCart(updatedCart);
    } catch (err) {
      Alert.alert(
        "Cart Error",
        err instanceof Error ? err.message : "Unable to update quantity.",
      );
    } finally {
      setActionLoading(false);
    }
  }

  // Remove item
  async function handleRemove(itemId: number) {
    if (actionLoading) return;

    try {
      setActionLoading(true);

      const updatedCart = await removeCartItem(itemId);

      setCart(updatedCart);
    } catch (err) {
      Alert.alert(
        "Cart Error",
        err instanceof Error ? err.message : "Unable to remove item.",
      );
    } finally {
      setActionLoading(false);
    }
  }

  // Place order using the selected delivery address
  async function handleCheckout() {
    if (actionLoading) return;

    if (!cart || cart.items.length === 0) {
      Alert.alert("Empty Cart", "Please add products before checkout.");
      return;
    }

    if (addresses.length === 0) {
      Alert.alert(
        "Delivery Address Required",
        "Please add a delivery address before placing your order.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Add Address",
            onPress: () => router.push("/addresses"),
          },
        ],
      );
      return;
    }

    if (selectedAddressId === null) {
      Alert.alert(
        "Select Delivery Address",
        "Please select a delivery address before checkout.",
      );
      return;
    }

    try {
      setActionLoading(true);

      // Send the selected address ID to the Spring Boot backend.
      const response = await placeOrder(selectedAddressId);

      // Refresh cart after successful order placement.
      const updatedCart = await getCart();
      setCart(updatedCart);

      Alert.alert(
        "Order Successful",
        `${response.message}\n\nOrder ID: ${response.order.orderId}\nTotal: ₹${response.order.totalAmount.toFixed(2)}`,
        [
          {
            text: "Continue Shopping",
            onPress: () => router.replace("/products"),
          },
        ],
      );
    } catch (err) {
      Alert.alert(
        "Checkout Error",
        err instanceof Error ? err.message : "Unable to place your order.",
      );
    } finally {
      setActionLoading(false);
    }
  }

  // PAY ONLINE (Razorpay): checks the cart and address, then opens the
  // payment screen (app/payment.tsx), which does the paying
  function handlePayOnline() {
    if (actionLoading) return;

    if (!cart || cart.items.length === 0) {
      Alert.alert("Empty Cart", "Please add products before checkout.");
      return;
    }

    if (addresses.length === 0) {
      Alert.alert(
        "Delivery Address Required",
        "Please add a delivery address before paying.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Add Address", onPress: () => router.push("/addresses") },
        ],
      );
      return;
    }

    if (selectedAddressId === null) {
      Alert.alert(
        "Select Delivery Address",
        "Please select a delivery address before paying.",
      );
      return;
    }

    // The payment screen shows the summary and does the paying. If an unpaid
    // order is already waiting, pay exactly that order.
    const waiting = cart.unpaidOrderId;
    router.push({
      pathname: "/payment",
      params:
        waiting != null
          ? { orderId: String(waiting) }
          : { addressId: String(selectedAddressId) },
    } as never);
  }

  // Asks the backend (which asks Razorpay) whether a payment was made that we
  // never heard about, for example when the browser closed right after paying.
  // Returns true if an order was settled, and tells the customer.
  async function settleIfPaid(): Promise<boolean> {
    try {
      const result = await reconcilePayment();
      if (!result.paid || !result.order) return false;

      setCart(await getCart());
      const order = result.order;

      if (order.status === "CANCELLED") {
        Alert.alert(
          "Payment received, but...",
          "An item sold out while you were paying, so the order was cancelled. Your payment will be refunded.",
        );
      } else {
        Alert.alert(
          "Payment received",
          `Order #${order.orderId} is confirmed. Total: ₹${order.totalAmount.toFixed(2)}`,
          [
            {
              text: "View order",
              onPress: () =>
                router.replace({
                  pathname: "/order-details",
                  params: { orderId: String(order.orderId) },
                } as never),
            },
          ],
        );
      }
      return true;
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await endSession();
      }
      return false;
    }
  }

  // The "I already paid" button in the locked-cart banner
  async function handleCheckStatus() {
    if (actionLoading) return;
    setActionLoading(true);
    const settled = await settleIfPaid();
    setActionLoading(false);

    if (!settled) {
      Alert.alert(
        "No payment found yet",
        "If you just paid, wait a few seconds and try again. Otherwise tap Pay now to pay for this order.",
      );
    }
  }

  // Cancel the order that is waiting for payment, which unlocks the cart
  function handleCancelUnpaid() {
    if (actionLoading || unpaidOrderId === null) return;

    Alert.alert(
      "Cancel this order?",
      "Nothing was charged. Your cart will be unlocked so you can change it.",
      [
        { text: "Keep it", style: "cancel" },
        {
          text: "Cancel order",
          style: "destructive",
          onPress: async () => {
            try {
              setActionLoading(true);
              await cancelOrder(unpaidOrderId);
              setCart(await getCart());
            } catch (err) {
              if (err instanceof SessionExpiredError) {
                await endSession();
                return;
              }
              Alert.alert(
                "Could not cancel",
                err instanceof Error
                  ? err.message
                  : "Unable to cancel the order.",
              );
            } finally {
              setActionLoading(false);
            }
          },
        },
      ],
    );
  }

  // Display loading screen
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={styles.message}>Loading your cart...</Text>
      </View>
    );
  }

  // The cart could not load: offer to try again, or go back
  if (error) {
    return (
      <View style={styles.center}>
        <EmptyState
          icon="refresh"
          title="Could not load your cart"
          message={error}
          actionLabel="Try again"
          onAction={() => setReloadKey((key) => key + 1)}
        />

        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Text style={styles.secondaryText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const cartItems = cart?.items ?? [];
  const hasItems = cartItems.length > 0;

  // An online order is waiting for payment: the cart can be seen but not changed
  const unpaidOrderId = cart?.unpaidOrderId ?? null;
  const locked = unpaidOrderId !== null;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={() => router.replace("/products")}
          style={styles.backRow}
          accessibilityRole="button"
          accessibilityLabel="Continue shopping"
          hitSlop={8}
        >
          <Icon name="chevronLeft" size={18} color={theme.primary} />
          <Text style={styles.backButton}>Continue Shopping</Text>
        </Pressable>

        <Text style={styles.heading} accessibilityRole="header">
          Shopping Cart
        </Text>
      </View>

      <ScrollView>
        {!hasItems ? (
          <EmptyState
            icon="cart"
            title="Your cart is empty"
            message="Add some products to get started."
            actionLabel="Browse products"
            onAction={() => router.replace("/products")}
          />
        ) : (
          <>
            {/* An online order is waiting: say so, and offer the way out */}
            {locked && (
              <View style={styles.lockBanner} accessibilityRole="alert">
                <Text style={styles.lockTitle}>
                  Order #{unpaidOrderId} is waiting for payment
                </Text>
                <Text style={styles.lockText}>
                  Your cart is locked so the payment matches what you see. Pay
                  for it with the button below, or cancel the order to change
                  your cart.
                </Text>
                <Pressable
                  style={styles.lockCheck}
                  disabled={actionLoading}
                  onPress={handleCheckStatus}
                  accessibilityRole="button"
                  accessibilityLabel="I already paid. Check the payment status."
                >
                  <Text style={styles.lockCheckText}>
                    I already paid: check status
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.lockCancel}
                  disabled={actionLoading}
                  onPress={handleCancelUnpaid}
                  accessibilityRole="button"
                  accessibilityLabel={`Cancel order ${unpaidOrderId}`}
                >
                  <Text style={styles.lockCancelText}>Cancel this order</Text>
                </Pressable>
              </View>
            )}

            {/* Cart Items */}
            {cartItems.map((item) => {
              const product = products.find((p) => p.id === item.productId);

              const stockLimitReached =
                product !== undefined && item.quantity >= product.stockQuantity;

              return (
                <View key={item.itemId} style={styles.cartItem}>
                  {product?.imageUrl ? (
                    <Image
                      source={{ uri: product.imageUrl }}
                      style={styles.productImage}
                      resizeMode="contain"
                      accessibilityLabel={item.productName}
                    />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Icon name="box" size={30} color={theme.textMuted} />
                    </View>
                  )}

                  <View style={styles.itemDetails}>
                    <Text style={styles.productName}>{item.productName}</Text>

                    <Text style={styles.price}>
                      ₹{item.unitPrice.toFixed(2)}
                    </Text>

                    <Text style={styles.subtotal}>
                      Subtotal: ₹{item.subtotal.toFixed(2)}
                    </Text>

                    {/* Quantity Controls */}
                    <View style={styles.actions}>
                      <Pressable
                        style={[
                          styles.quantityButton,
                          (actionLoading || locked) && styles.disabledButton,
                        ]}
                        disabled={actionLoading || locked}
                        onPress={() => decreaseQuantity(item)}
                        accessibilityRole="button"
                        accessibilityLabel={
                          item.quantity <= 1
                            ? `Remove ${item.productName} from cart`
                            : `Decrease quantity of ${item.productName}`
                        }
                        accessibilityState={{
                          disabled: actionLoading || locked,
                        }}
                      >
                        <Text style={styles.quantityButtonText}>−</Text>
                      </Pressable>

                      <Text
                        style={styles.quantity}
                        accessibilityLabel={`Quantity ${item.quantity}`}
                      >
                        {item.quantity}
                      </Text>

                      <Pressable
                        style={[
                          styles.quantityButton,
                          (actionLoading || stockLimitReached || locked) &&
                            styles.disabledButton,
                        ]}
                        disabled={actionLoading || stockLimitReached || locked}
                        onPress={() => increaseQuantity(item)}
                        accessibilityRole="button"
                        accessibilityLabel={
                          stockLimitReached
                            ? `No more stock of ${item.productName}`
                            : `Increase quantity of ${item.productName}`
                        }
                        accessibilityState={{
                          disabled:
                            actionLoading || stockLimitReached || locked,
                        }}
                      >
                        <Text style={styles.quantityButtonText}>+</Text>
                      </Pressable>
                    </View>

                    <Pressable
                      disabled={actionLoading || locked}
                      onPress={() => handleRemove(item.itemId)}
                      style={[
                        styles.removeButton,
                        locked && styles.disabledButton,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${item.productName} from cart`}
                    >
                      <Text style={styles.removeText}>Remove</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}

            {/* Delivery Address Selection */}
            <View style={styles.addressSection}>
              <View style={styles.addressHeader}>
                <Text style={styles.summaryHeading} accessibilityRole="header">
                  Delivery Address
                </Text>

                <Pressable
                  onPress={() => router.push("/addresses")}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <Text style={styles.manageAddressText}>Manage Addresses</Text>
                </Pressable>
              </View>

              {addressError ? (
                <Text style={styles.error}>{addressError}</Text>
              ) : addresses.length === 0 ? (
                <View>
                  <Text style={styles.message}>
                    You have not saved any delivery addresses yet.
                  </Text>

                  <Pressable
                    style={styles.primaryButton}
                    onPress={() => router.push("/addresses")}
                    accessibilityRole="button"
                  >
                    <Text style={styles.buttonText}>
                      + Add Delivery Address
                    </Text>
                  </Pressable>
                </View>
              ) : (
                addresses.map((address) => {
                  const selected = selectedAddressId === address.id;

                  return (
                    <Pressable
                      key={address.id}
                      style={[
                        styles.addressCard,
                        selected && styles.selectedAddressCard,
                      ]}
                      onPress={() => setSelectedAddressId(address.id)}
                      disabled={actionLoading}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={`${address.recipientName}, ${address.addressLine1}, ${address.city}${selected ? ", selected for delivery" : ""}`}
                    >
                      <View style={styles.addressCardHeader}>
                        <View style={styles.addressTitleRow}>
                          <View
                            style={[
                              styles.radioOuter,
                              selected && styles.radioOuterSelected,
                            ]}
                          >
                            {selected && <View style={styles.radioInner} />}
                          </View>

                          <Text style={styles.addressName}>
                            {address.recipientName}
                          </Text>
                        </View>

                        <View style={styles.addressBadges}>
                          <Text style={styles.addressTypeBadge}>
                            {address.addressType}
                          </Text>

                          {address.defaultAddress && (
                            <Text style={styles.defaultBadge}>DEFAULT</Text>
                          )}
                        </View>
                      </View>

                      <Text style={styles.addressText}>
                        {address.addressLine1}
                        {address.addressLine2
                          ? `, ${address.addressLine2}`
                          : ""}
                      </Text>

                      <Text style={styles.addressText}>
                        {address.city}, {address.state} - {address.pinCode}
                      </Text>

                      <Text style={styles.addressPhone}>
                        Phone: {address.phoneNumber}
                      </Text>

                      {selected && (
                        <Text style={styles.selectedText}>
                          ✓ Selected for delivery
                        </Text>
                      )}
                    </Pressable>
                  );
                })
              )}
            </View>

            {/* Cart Summary (the Checkout button is in the bar below) */}
            <View style={styles.summary}>
              <Text style={styles.summaryHeading} accessibilityRole="header">
                Order Summary
              </Text>

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Total Items</Text>
                <Text style={styles.summaryLabel}>{cart?.totalItems ?? 0}</Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Grand Total</Text>

                <Text style={styles.grandTotal}>
                  ₹{(cart?.totalAmount ?? 0).toFixed(2)}
                </Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* Always visible, so the total and Checkout never scroll away */}
      {hasItems && (
        <View
          style={[styles.checkoutBar, { paddingBottom: insets.bottom + 12 }]}
        >
          <View style={styles.checkoutTotal}>
            <Text style={styles.checkoutTotalLabel}>Total</Text>
            <Text style={styles.checkoutTotalAmount}>
              ₹{(cart?.totalAmount ?? 0).toFixed(2)}
            </Text>
          </View>

          <Pressable
            style={[
              styles.checkoutButton,
              (actionLoading || addresses.length === 0) &&
                styles.disabledButton,
            ]}
            disabled={actionLoading}
            onPress={handlePayOnline}
            accessibilityRole="button"
            accessibilityLabel={`Pay online, total ${(cart?.totalAmount ?? 0).toFixed(2)} rupees`}
            accessibilityState={{ busy: actionLoading }}
          >
            {actionLoading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>
                {locked ? "Pay now" : "Pay online"}
              </Text>
            )}
          </Pressable>

          <Pressable
            style={[
              styles.codButton,
              (actionLoading || addresses.length === 0 || locked) &&
                styles.disabledButton,
            ]}
            disabled={actionLoading || locked}
            onPress={handleCheckout}
            accessibilityRole="button"
            accessibilityLabel="Place order and pay on delivery"
          >
            <Text style={styles.codText}>Pay on delivery instead</Text>
          </Pressable>

          {addresses.length === 0 && (
            <Text style={styles.addressHint}>
              Add a delivery address to place your order.
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: t.bg },
    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
      backgroundColor: t.bg,
    },
    header: {
      backgroundColor: t.surface,
      paddingHorizontal: 16,
      paddingBottom: 14,
      borderBottomWidth: 1,
      borderBottomColor: t.border,
    },
    backRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      minHeight: 44,
      alignSelf: "flex-start",
    },
    backButton: { color: t.primaryDark, fontSize: 15, fontWeight: "600" },
    heading: { fontSize: 24, fontWeight: "bold", color: t.primaryDark },
    message: { color: t.textMuted, marginTop: 10, textAlign: "center" },
    error: { color: t.danger, textAlign: "center", marginBottom: 16 },
    cartItem: {
      flexDirection: "row",
      backgroundColor: t.surface,
      marginHorizontal: 10,
      marginTop: 10,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.border,
    },
    productImage: {
      width: 100,
      height: 120,
      backgroundColor: "#ffffff",
      borderRadius: 8,
    },
    imagePlaceholder: {
      width: 100,
      height: 120,
      backgroundColor: t.bg,
      borderRadius: 8,
      justifyContent: "center",
      alignItems: "center",
    },
    itemDetails: { flex: 1, marginLeft: 12 },
    productName: { fontSize: 17, fontWeight: "bold", color: t.text },
    price: { fontSize: 16, color: t.primaryDark, marginTop: 6 },
    subtotal: { fontWeight: "bold", marginTop: 6, color: t.text },
    actions: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 12,
      marginTop: 10,
    },
    quantityButton: {
      backgroundColor: t.primary,
      minWidth: 44,
      minHeight: 44,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    quantityButtonText: { color: "#ffffff", fontWeight: "bold", fontSize: 20 },
    quantity: { fontSize: 17, fontWeight: "bold", color: t.text },
    disabledButton: { opacity: 0.4 },
    removeButton: {
      minHeight: 44,
      justifyContent: "center",
      alignSelf: "flex-start",
    },
    removeText: { color: t.danger, fontWeight: "bold" },
    addressSection: {
      backgroundColor: t.surface,
      padding: 16,
      marginHorizontal: 10,
      marginTop: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.border,
    },
    addressHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 12,
    },
    manageAddressText: {
      color: t.primaryDark,
      fontWeight: "bold",
      fontSize: 13,
    },
    addressCard: {
      borderWidth: 1,
      borderColor: t.border,
      borderRadius: 10,
      padding: 12,
      marginBottom: 10,
      backgroundColor: t.surface,
    },
    selectedAddressCard: {
      borderColor: t.primary,
      borderWidth: 2,
      backgroundColor: t.primarySoft,
    },
    addressCardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 8,
    },
    addressTitleRow: { flexDirection: "row", alignItems: "center", flex: 1 },
    radioOuter: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: t.textMuted,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 9,
    },
    radioOuterSelected: { borderColor: t.primary },
    radioInner: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: t.primary,
    },
    addressName: {
      fontSize: 16,
      fontWeight: "bold",
      flexShrink: 1,
      color: t.text,
    },
    addressBadges: { flexDirection: "row", gap: 5, flexWrap: "wrap" },
    addressTypeBadge: {
      color: t.textMuted,
      backgroundColor: t.bg,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 4,
      fontSize: 11,
      fontWeight: "bold",
      overflow: "hidden",
    },
    defaultBadge: {
      color: t.primaryDark,
      backgroundColor: t.primarySoft,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 4,
      fontSize: 11,
      fontWeight: "bold",
      overflow: "hidden",
    },
    addressText: { color: t.text, fontSize: 14, lineHeight: 21 },
    addressPhone: { color: t.textMuted, marginTop: 5, fontSize: 13 },
    selectedText: {
      color: t.primaryDark,
      fontWeight: "bold",
      fontSize: 12,
      marginTop: 8,
    },
    summary: {
      backgroundColor: t.surface,
      padding: 20,
      margin: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: t.border,
    },
    summaryHeading: {
      fontSize: 20,
      fontWeight: "bold",
      marginBottom: 12,
      color: t.text,
    },
    summaryRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginVertical: 6,
    },
    summaryLabel: { color: t.text, fontSize: 15 },
    grandTotal: { fontSize: 22, fontWeight: "bold", color: t.primaryDark },
    primaryButton: {
      backgroundColor: t.primary,
      minHeight: 48,
      paddingHorizontal: 16,
      borderRadius: 10,
      marginTop: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    secondaryButton: {
      minHeight: 44,
      paddingHorizontal: 20,
      justifyContent: "center",
    },
    secondaryText: { color: t.primaryDark, fontWeight: "bold" },
    checkoutBar: {
      backgroundColor: t.surface,
      borderTopWidth: 1,
      borderTopColor: t.border,
      paddingHorizontal: 16,
      paddingTop: 12,
      elevation: 12,
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 12,
    },
    checkoutTotal: { minWidth: 90 },
    checkoutTotalLabel: { color: t.textMuted, fontSize: 12 },
    checkoutTotalAmount: {
      color: t.primaryDark,
      fontSize: 20,
      fontWeight: "800",
    },
    checkoutButton: {
      flex: 1,
      minWidth: 160,
      minHeight: 50,
      backgroundColor: t.primary,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 12,
    },
    lockBanner: {
      backgroundColor: t.primarySoft,
      borderColor: t.primary,
      borderWidth: 1,
      borderRadius: 12,
      marginHorizontal: 10,
      marginTop: 10,
      padding: 14,
      gap: 6,
    },
    lockTitle: { color: t.primaryDark, fontWeight: "bold", fontSize: 15 },
    lockText: { color: t.text, fontSize: 13, lineHeight: 19 },
    lockCheck: {
      alignSelf: "flex-start",
      minHeight: 44,
      justifyContent: "center",
      paddingHorizontal: 4,
    },
    lockCheckText: { color: t.primaryDark, fontWeight: "bold" },
    lockCancel: {
      alignSelf: "flex-start",
      minHeight: 44,
      justifyContent: "center",
      paddingHorizontal: 4,
    },
    lockCancelText: { color: t.danger, fontWeight: "bold" },
    codButton: {
      width: "100%",
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
    },
    codText: { color: t.primaryDark, fontWeight: "bold", fontSize: 14 },
    addressHint: {
      width: "100%",
      color: t.textMuted,
      textAlign: "center",
      fontSize: 12,
    },
    buttonText: { color: "#ffffff", fontWeight: "bold" },
  });
