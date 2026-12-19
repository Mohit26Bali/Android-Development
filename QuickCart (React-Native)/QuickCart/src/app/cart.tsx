import { useCallback, useState } from "react";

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

import {
  getCart,
  removeCartItem,
  updateCartItem,
} from "../services/cartService";

import { getProducts } from "../services/productService";
import { getAddresses } from "../services/addressService";
import { placeOrder } from "../services/orderService";

import type { CartItemResponse, CartResponse } from "../types/cartApi";
import type { Product } from "../types/product";
import type { Address } from "../types/address";

export default function CartScreen() {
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
    }, []),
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

  // Display loading screen
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#00796b" />
        <Text style={styles.message}>Loading your cart...</Text>
      </View>
    );
  }

  // Display cart loading error
  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>

        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.buttonText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const cartItems = cart?.items ?? [];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.replace("/products")}>
          <Text style={styles.backButton}>← Continue Shopping</Text>
        </Pressable>

        <Text style={styles.heading}>Shopping Cart</Text>
      </View>

      <ScrollView>
        {cartItems.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🛒</Text>

            <Text style={styles.emptyHeading}>Your cart is empty</Text>

            <Text style={styles.message}>
              Add some products to get started.
            </Text>

            <Pressable
              style={styles.primaryButton}
              onPress={() => router.replace("/products")}
            >
              <Text style={styles.buttonText}>Browse Products</Text>
            </Pressable>
          </View>
        ) : (
          <>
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
                    />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Text>No Image</Text>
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
                          actionLoading && styles.disabledButton,
                        ]}
                        disabled={actionLoading}
                        onPress={() => decreaseQuantity(item)}
                      >
                        <Text style={styles.buttonText}>−</Text>
                      </Pressable>

                      <Text style={styles.quantity}>{item.quantity}</Text>

                      <Pressable
                        style={[
                          styles.quantityButton,
                          (actionLoading || stockLimitReached) &&
                            styles.disabledButton,
                        ]}
                        disabled={actionLoading || stockLimitReached}
                        onPress={() => increaseQuantity(item)}
                      >
                        <Text style={styles.buttonText}>+</Text>
                      </Pressable>
                    </View>

                    <Pressable
                      disabled={actionLoading}
                      onPress={() => handleRemove(item.itemId)}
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
                <Text style={styles.summaryHeading}>Delivery Address</Text>

                <Pressable onPress={() => router.push("/addresses")}>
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

            {/* Cart Summary */}
            <View style={styles.summary}>
              <Text style={styles.summaryHeading}>Order Summary</Text>

              <View style={styles.summaryRow}>
                <Text>Total Items</Text>
                <Text>{cart?.totalItems ?? 0}</Text>
              </View>

              <View style={styles.summaryRow}>
                <Text>Grand Total</Text>

                <Text style={styles.grandTotal}>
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
                onPress={handleCheckout}
              >
                {actionLoading ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.buttonText}>Proceed to Checkout</Text>
                )}
              </Pressable>

              {addresses.length === 0 && (
                <Text style={styles.addressHint}>
                  Add a delivery address to place your order.
                </Text>
              )}
            </View>
          </>
        )}
      </ScrollView>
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
    backgroundColor: "#ffffff",
    padding: 16,
  },
  backButton: {
    color: "#00796b",
    fontSize: 15,
    marginBottom: 12,
  },
  heading: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#00695c",
  },
  message: {
    color: "#777777",
    marginTop: 10,
    textAlign: "center",
  },
  error: {
    color: "#d32f2f",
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
  cartItem: {
    flexDirection: "row",
    backgroundColor: "#ffffff",
    margin: 10,
    padding: 12,
    borderRadius: 10,
    elevation: 2,
  },
  productImage: {
    width: 110,
    height: 130,
  },
  imagePlaceholder: {
    width: 110,
    height: 130,
    backgroundColor: "#eeeeee",
    justifyContent: "center",
    alignItems: "center",
  },
  itemDetails: {
    flex: 1,
    marginLeft: 12,
  },
  productName: {
    fontSize: 17,
    fontWeight: "bold",
  },
  price: {
    fontSize: 16,
    color: "#00796b",
    marginTop: 6,
  },
  subtotal: {
    fontWeight: "bold",
    marginTop: 6,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
    marginTop: 12,
  },
  quantityButton: {
    backgroundColor: "#00796b",
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderRadius: 5,
  },
  quantity: {
    fontSize: 16,
    fontWeight: "bold",
  },
  disabledButton: {
    opacity: 0.4,
  },
  removeText: {
    color: "#d32f2f",
    marginTop: 10,
    fontWeight: "bold",
  },
  addressSection: {
    backgroundColor: "#ffffff",
    padding: 16,
    margin: 10,
    borderRadius: 10,
    elevation: 2,
  },
  addressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  manageAddressText: {
    color: "#00796b",
    fontWeight: "bold",
    fontSize: 13,
  },
  addressCard: {
    borderWidth: 1,
    borderColor: "#dddddd",
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    backgroundColor: "#ffffff",
  },
  selectedAddressCard: {
    borderColor: "#00796b",
    borderWidth: 2,
    backgroundColor: "#f0faf8",
  },
  addressCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8,
  },
  addressTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#888888",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 9,
  },
  radioOuterSelected: {
    borderColor: "#00796b",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#00796b",
  },
  addressName: {
    fontSize: 16,
    fontWeight: "bold",
    flexShrink: 1,
  },
  addressBadges: {
    flexDirection: "row",
    gap: 5,
    flexWrap: "wrap",
  },
  addressTypeBadge: {
    color: "#555555",
    backgroundColor: "#eeeeee",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
    fontSize: 11,
    fontWeight: "bold",
  },
  defaultBadge: {
    color: "#00695c",
    backgroundColor: "#d8f2eb",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
    fontSize: 11,
    fontWeight: "bold",
  },
  addressText: {
    color: "#444444",
    fontSize: 14,
    lineHeight: 21,
  },
  addressPhone: {
    color: "#555555",
    marginTop: 5,
    fontSize: 13,
  },
  selectedText: {
    color: "#00796b",
    fontWeight: "bold",
    fontSize: 12,
    marginTop: 8,
  },
  summary: {
    backgroundColor: "#ffffff",
    padding: 20,
    margin: 10,
    borderRadius: 10,
  },
  summaryHeading: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 15,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 8,
  },
  grandTotal: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#00695c",
  },
  primaryButton: {
    backgroundColor: "#00796b",
    padding: 13,
    borderRadius: 8,
    marginTop: 20,
    alignItems: "center",
  },
  checkoutButton: {
    backgroundColor: "#00796b",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  addressHint: {
    color: "#777777",
    textAlign: "center",
    fontSize: 12,
    marginTop: 10,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
});
