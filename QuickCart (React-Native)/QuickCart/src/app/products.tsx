import { useCallback, useEffect, useRef, useState } from "react";

import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { router, useFocusEffect } from "expo-router";

import ProductCard from "../components/ProductCard";

import { SessionExpiredError } from "../services/api";
import { addCartItem, getCart } from "../services/cartService";
import { deleteProduct, getProducts } from "../services/productService";
import { registerDevicePushToken } from "../services/pushTokenService";
import { endSession } from "../services/session";
import { useOpenOrderFromNotification } from "../services/useOpenOrderFromNotification";
import { getUser, type SavedUser } from "../services/tokenService";

import type { Product } from "../types/product";

// One shortcut in the row under the header: a round icon, a label, and
// (for the cart) a red count badge
function ActionItem({
  icon,
  label,
  badge = 0,
  onPress,
}: {
  icon: string;
  label: string;
  badge?: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      style={styles.actionItem}
      onPress={onPress}
    >
      <View style={styles.actionCircle}>
        <Text style={styles.cartIcon}>{icon}</Text>

        {badge > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge > 99 ? "99+" : badge}</Text>
          </View>
        )}
      </View>

      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Only the number is kept here, for the badge. The cart itself is on its own screen.
  const [cartCount, setCartCount] = useState(0);
  const [adding, setAdding] = useState(false);

  const [user, setUser] = useState<SavedUser | null>(null);

  // What the user may do. Customers shop; admins manage orders. Until the
  // saved profile has been read, neither is true and the header stays bare.
  const isCustomer = user?.role === "CUSTOMER";
  const isAdmin = user?.role === "ADMIN";

  // Load products from Spring Boot
  // silent = refresh in the background: no spinner, and a failure keeps the old list
  const loadProducts = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
        setError(null);
      }

      setProducts(await getProducts());
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await endSession();
        return;
      }

      if (!silent) {
        setError(
          err instanceof Error ? err.message : "Unable to load products.",
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Load the products when the screen opens, and refresh them every time it
  // comes back into view (an order lowers the stock)
  const loadedOnce = useRef(false);

  useFocusEffect(
    useCallback(() => {
      loadProducts(loadedOnce.current);
      loadedOnce.current = true;
    }, [loadProducts]),
  );

  // Refresh the badge whenever this screen comes back into view, e.g. after
  // the cart screen changed something
  useFocusEffect(
    useCallback(() => {
      // Only customers have a cart (the backend refuses it to anyone else)
      if (!isCustomer) return;

      async function refreshCount() {
        try {
          setCartCount((await getCart()).totalItems);
        } catch (err) {
          if (err instanceof SessionExpiredError) {
            await endSession();
          }
          // any other problem: keep the number we have
        }
      }

      refreshCount();
    }, [isCustomer]),
  );

  // Tapping an order notification opens that order
  useOpenOrderFromNotification(isCustomer);

  // A customer's phone tells the backend where to send order notifications.
  // This also covers fingerprint unlock, which never goes through login.
  useEffect(() => {
    if (isCustomer) {
      registerDevicePushToken();
    }
  }, [isCustomer]);

  // Load saved user profile
  useEffect(() => {
    async function loadUser() {
      try {
        setUser(await getUser());
      } catch (err) {
        console.log("Unable to load user profile:", err);
      }
    }

    loadUser();
  }, []);

  // Add product through backend API
  // A short confirmation at the bottom of the screen ("... added to cart")
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showToast(text: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);

    setToast(text);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }

  // Do not leave a timer running when the screen closes
  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  async function handleAddToCart(product: Product) {
    if (!isCustomer || adding) {
      return;
    }

    if (product.stockQuantity <= 0) {
      Alert.alert("Out of Stock", "This product is unavailable.");
      return;
    }

    try {
      setAdding(true);

      const updatedCart = await addCartItem({
        productId: product.id,
        quantity: 1,
      });

      setCartCount(updatedCart.totalItems);

      const line = updatedCart.items.find((i) => i.productId === product.id);
      showToast(
        line && line.quantity > 1
          ? `${product.name} added (${line.quantity} in cart)`
          : `${product.name} added to cart`,
      );
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await endSession();
        return;
      }

      Alert.alert(
        "Cart Error",
        err instanceof Error ? err.message : "Unable to add product.",
      );
    } finally {
      setAdding(false);
    }
  }

  // ADMIN: delete a product, after asking
  function askToDelete(product: Product) {
    Alert.alert(
      "Delete this product?",
      `"${product.name}" will be removed from the catalogue and from any customer's cart. Orders already placed keep their details.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => confirmDelete(product),
        },
      ],
    );
  }

  async function confirmDelete(product: Product) {
    try {
      await deleteProduct(product.id);

      // Show the list without it
      await loadProducts(true);
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await endSession();
        return;
      }

      Alert.alert(
        "Could not delete",
        err instanceof Error ? err.message : "Unable to delete the product.",
      );
    }
  }

  // Logout - the cart stays saved on the server (MySQL) for the next login
  async function handleLogout() {
    try {
      await endSession();
    } catch (err) {
      Alert.alert(
        "Logout Error",
        err instanceof Error ? err.message : "Unable to logout.",
      );
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTitle}>
            <Image
              source={require("../../assets/images/quickcart-logo.png")}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="QuickCart"
            />

            <Text style={{ color: "#555555", marginTop: 4 }} numberOfLines={1}>
              Welcome, {user?.name ?? "Customer"}
            </Text>
          </View>

          <Pressable onPress={handleLogout} style={styles.logoutButton}>
            <Text style={styles.buttonText}>Logout</Text>
          </Pressable>
        </View>

        {/* The shortcuts get their own row, so they never push each other off the screen */}
        {isCustomer && (
          <View style={styles.actionBar}>
            <ActionItem
              icon="👤"
              label="Profile"
              onPress={() => router.push("/profile" as never)}
            />
            <ActionItem
              icon="📍"
              label="Addresses"
              onPress={() => router.push("/addresses" as never)}
            />
            <ActionItem
              icon="🛒"
              label="Cart"
              badge={cartCount}
              onPress={() => router.push("/cart" as never)}
            />
            <ActionItem
              icon="📦"
              label="Orders"
              onPress={() => router.push("/orders" as never)}
            />
            <ActionItem
              icon="📊"
              label="Analytics"
              onPress={() => router.push("/analytics" as never)}
            />
          </View>
        )}

        {isAdmin && (
          <View style={styles.actionBar}>
            <ActionItem
              icon="⚙️"
              label="Admin Orders"
              onPress={() => router.push("/admin-orders" as never)}
            />
            <ActionItem
              icon="📊"
              label="Analytics"
              onPress={() => router.push("/admin-analytics" as never)}
            />
          </View>
        )}

        <Text style={styles.sectionHeading}>Product Catalogue</Text>

        {isAdmin && (
          <Pressable
            style={styles.addProductButton}
            onPress={() => router.push("/admin-create-product" as never)}
          >
            <Text style={styles.buttonText}>＋ Add product</Text>
          </Pressable>
        )}

        {loading ? (
          <Text style={styles.emptyText}>Loading products...</Text>
        ) : error ? (
          <View>
            <Text style={{ color: "red", padding: 16 }}>{error}</Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => loadProducts()}
            >
              <Text style={styles.buttonText}>Retry</Text>
            </Pressable>
          </View>
        ) : products.length === 0 ? (
          <Text style={styles.emptyText}>No products available.</Text>
        ) : (
          products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={handleAddToCart}
              showAddToCart={isCustomer}
              onEdit={
                isAdmin
                  ? (p) =>
                      router.push({
                        pathname: "/admin-edit-product",
                        params: { productId: String(p.id) },
                      } as never)
                  : undefined
              }
              onDelete={isAdmin ? askToDelete : undefined}
            />
          ))
        )}
      </ScrollView>

      {toast && (
        <View style={styles.toast}>
          <Text style={styles.toastText} numberOfLines={2}>
            ✓ {toast}
          </Text>

          <Pressable onPress={() => router.push("/cart" as never)}>
            <Text style={styles.toastAction}>VIEW CART</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  toast: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: "#263238",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    elevation: 6,
  },
  toastText: {
    flex: 1,
    color: "#ffffff",
    fontSize: 15,
  },
  toastAction: {
    color: "#80cbc4",
    fontWeight: "bold",
  },
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#ffffff",
  },
  logo: {
    width: 170,
    height: 58,
  },
  headerTitle: {
    flex: 1, // takes the free space and lets the long name shrink
    marginRight: 12,
  },
  actionBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#ffffff",
    paddingHorizontal: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  actionItem: {
    flex: 1,
    alignItems: "center",
  },
  actionCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#e0f2f1",
    alignItems: "center",
    justifyContent: "center",
  },
  actionLabel: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: "600",
    color: "#00695c",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  cartIconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#e0f2f1",
    alignItems: "center",
    justifyContent: "center",
  },
  adminButton: {
    backgroundColor: "#e0f2f1",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
  },
  adminText: {
    color: "#00695c",
    fontWeight: "bold",
  },
  cartIcon: {
    fontSize: 22,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: "#d32f2f",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "bold",
  },
  logoutButton: {
    backgroundColor: "#d32f2f",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
  },
  addProductButton: {
    backgroundColor: "#00796b",
    alignSelf: "flex-start",
    marginHorizontal: 12,
    marginBottom: 6,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 8,
  },
  retryButton: {
    backgroundColor: "#00796b",
    alignSelf: "flex-start",
    marginHorizontal: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  sectionHeading: {
    fontSize: 20,
    fontWeight: "bold",
    margin: 12,
  },
  emptyText: {
    padding: 16,
    color: "#777777",
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
});
