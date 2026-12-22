import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { router, useFocusEffect } from "expo-router";

import EmptyState from "../components/EmptyState";
import FloatingAssistant from "../components/FloatingAssistant";
import Icon from "../components/Icon";
import FilterSheet, { type Sort } from "../components/FilterSheet";
import ProductDetailsSheet from "../components/ProductDetailsSheet";
import ProductGridCard, {
  ProductGridSkeleton,
} from "../components/ProductGridCard";
import SideMenu, { type MenuItem } from "../components/SideMenu";

import { SessionExpiredError } from "../services/api";
import { addCartItem, getCart } from "../services/cartService";
import { deleteProduct, getProducts } from "../services/productService";
import { registerDevicePushToken } from "../services/pushTokenService";
import { endSession } from "../services/session";
import { useOpenOrderFromNotification } from "../services/useOpenOrderFromNotification";
import { tapFeedback } from "../services/feedback";
import { getUser, type SavedUser } from "../services/tokenService";
import { useTheme, type Theme } from "../theme";

import type { Product } from "../types/product";

// "Under ₹X" chips: the highest price to show
const PRICE_CAPS = [2000, 10000, 30000];

export default function HomeScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Only the number is kept here, for the badge. The cart itself is on its own screen.
  const [cartCount, setCartCount] = useState(0);
  const [adding, setAdding] = useState(false);

  const [user, setUser] = useState<SavedUser | null>(null);

  // The hamburger menu, the search box and the chosen category
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(ALL);

  // Sorting, price limit, "in stock only", pull-to-refresh, and the product
  // whose details sheet is open
  const [sort, setSort] = useState<Sort>("featured");
  const [priceCap, setPriceCap] = useState<number | null>(null);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [detailsProduct, setDetailsProduct] = useState<Product | null>(null);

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
      tapFeedback();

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

  // Category chips come from the products themselves, so a new category
  // added by an admin shows up by itself
  const categories = useMemo(
    () => [ALL, ...Array.from(new Set(products.map((p) => p.category))).sort()],
    [products],
  );
  const activeCategory = categories.includes(selectedCategory)
    ? selectedCategory
    : ALL;

  const visibleProducts = useMemo(() => {
    const text = query.trim().toLowerCase();
    const list = products.filter(
      (p) =>
        (activeCategory === ALL || p.category === activeCategory) &&
        (priceCap === null || p.price <= priceCap) &&
        (!inStockOnly || p.stockQuantity > 0) &&
        (text === "" ||
          p.name.toLowerCase().includes(text) ||
          p.category.toLowerCase().includes(text)),
    );
    if (sort === "priceAsc") list.sort((a, b) => a.price - b.price);
    if (sort === "priceDesc") list.sort((a, b) => b.price - a.price);
    return list;
  }, [products, activeCategory, query, priceCap, inStockOnly, sort]);

  async function handleRefresh() {
    setRefreshing(true);
    await loadProducts(true);
    setRefreshing(false);
  }

  // How many of the sheet's filters are switched on (shown on the button)
  const filterCount =
    (priceCap !== null ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (sort !== "featured" ? 1 : 0);
  const filtersActive = filterCount > 0;

  function resetFilters() {
    setSort("featured");
    setPriceCap(null);
    setInStockOnly(false);
  }

  const menuItems: MenuItem[] = isCustomer
    ? [
        {
          icon: "user",
          label: "My Profile",
          onPress: () => router.push("/profile" as never),
        },
        {
          icon: "pin",
          label: "My Addresses",
          onPress: () => router.push("/addresses" as never),
        },
        {
          icon: "robot",
          label: "Ask QuickCart AI",
          onPress: () => router.push("/chat" as never),
        },
        {
          icon: "cart",
          label: "My Cart",
          badge: cartCount,
          onPress: () => router.push("/cart" as never),
        },
        {
          icon: "box",
          label: "My Orders",
          onPress: () => router.push("/orders" as never),
        },
        {
          icon: "chart",
          label: "Analytics",
          onPress: () => router.push("/analytics" as never),
        },
      ]
    : isAdmin
      ? [
          {
            icon: "list",
            label: "Admin Orders",
            onPress: () => router.push("/admin-orders" as never),
          },
          {
            icon: "chart",
            label: "Analytics",
            onPress: () => router.push("/admin-analytics" as never),
          },
          {
            icon: "plus",
            label: "Add Product",
            onPress: () => router.push("/admin-create-product" as never),
          },
        ]
      : [];

  // Everything above the grid: it scrolls away together with the products
  const header = (
    <View>
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Icon name="search" size={18} color={theme.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products"
            placeholderTextColor={theme.textMuted}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            autoCorrect={false}
          />
          {query !== "" && (
            <Pressable
              onPress={() => setQuery("")}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Icon name="close" size={18} color={theme.textMuted} />
            </Pressable>
          )}
        </View>
        <Pressable
          style={styles.filterButton}
          onPress={() => setFiltersOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={
            filterCount > 0 ? `Filters, ${filterCount} active` : "Filters"
          }
        >
          <Icon name="sort" size={20} color={theme.primaryDark} />
          {filterCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{filterCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {categories.map((category) => (
          <Chip
            key={category}
            label={category}
            selected={category === activeCategory}
            onPress={() => setSelectedCategory(category)}
          />
        ))}
      </ScrollView>

      <View style={styles.headingRow}>
        <Text style={styles.sectionHeading}>
          {activeCategory === ALL ? "Product Catalogue" : activeCategory}
        </Text>
        <Text style={styles.sectionCount}>
          {visibleProducts.length}{" "}
          {visibleProducts.length === 1 ? "item" : "items"}
        </Text>
        {filtersActive && (
          <Pressable
            onPress={resetFilters}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Text style={styles.clearFilters}>Clear filters</Text>
          </Pressable>
        )}
      </View>

      {isAdmin && (
        <Pressable
          style={styles.addProductButton}
          onPress={() => router.push("/admin-create-product" as never)}
        >
          <Icon name="plus" size={18} color="#ffffff" />
          <Text style={styles.buttonText}>Add product</Text>
        </Pressable>
      )}
    </View>
  );

  // The grid shows two products per row. A grey placeholder stands in while
  // loading, and an empty slot keeps the last odd product from stretching.
  type GridItem = Product | "skeleton" | "filler";
  const gridData: GridItem[] = loading
    ? ["skeleton", "skeleton", "skeleton", "skeleton"]
    : visibleProducts.length % 2 === 1
      ? [...visibleProducts, "filler"]
      : visibleProducts;

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={() => setMenuOpen(true)}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          hitSlop={8}
        >
          <Icon name="menu" size={22} color={theme.primaryDark} />
        </Pressable>

        <View style={styles.headerTitle}>
          <View style={styles.logoBox}>
            <Image
              source={require("../../assets/images/quickcart-logo.png")}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="QuickCart"
            />
          </View>

          <Text style={styles.welcome} numberOfLines={1}>
            Welcome, {user?.name ?? "Customer"}
          </Text>
        </View>

        {isCustomer && (
          <Pressable
            onPress={() => router.push("/cart" as never)}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={
              cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"
            }
          >
            <Icon name="cart" size={22} color={theme.primaryDark} />

            {cartCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {cartCount > 99 ? "99+" : cartCount}
                </Text>
              </View>
            )}
          </Pressable>
        )}
      </View>

      <FlatList
        data={gridData}
        numColumns={2}
        keyExtractor={(item, index) =>
          typeof item === "string" ? `${item}-${index}` : String(item.id)
        }
        ListHeaderComponent={header}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.column}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.primary]}
            tintColor={theme.primary}
          />
        }
        renderItem={({ item }) => {
          if (item === "skeleton") return <ProductGridSkeleton />;
          if (item === "filler") return <View style={styles.filler} />;
          return (
            <ProductGridCard
              product={item}
              onPress={setDetailsProduct}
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
          );
        }}
        ListEmptyComponent={
          loading ? undefined : error ? (
            <EmptyState
              icon="refresh"
              title="Could not load products"
              message={error}
              actionLabel="Try again"
              onAction={() => loadProducts()}
            />
          ) : products.length === 0 ? (
            <EmptyState
              icon="box"
              title="No products yet"
              message="Products will appear here once they are added."
            />
          ) : (
            <EmptyState
              icon="search"
              title="Nothing matches"
              message="Try a different word, or clear the filters."
              actionLabel="Clear search and filters"
              onAction={() => {
                setQuery("");
                setSelectedCategory(ALL);
                setSort("featured");
                setPriceCap(null);
                setInStockOnly(false);
              }}
            />
          )
        }
      />

      {/* The chat robot that floats over the catalogue (customers only) */}
      {isCustomer && (
        <FloatingAssistant onPress={() => router.push("/chat" as never)} />
      )}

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

      <FilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        sort={sort}
        onSort={setSort}
        priceCap={priceCap}
        onPriceCap={setPriceCap}
        priceCaps={PRICE_CAPS}
        inStockOnly={inStockOnly}
        onInStockOnly={setInStockOnly}
        resultCount={visibleProducts.length}
        onReset={resetFilters}
      />

      <ProductDetailsSheet
        product={detailsProduct}
        onClose={() => setDetailsProduct(null)}
        onAddToCart={isCustomer ? handleAddToCart : undefined}
      />

      <SideMenu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={user?.name ?? "Guest"}
        subtitle={isAdmin ? "Administrator" : "Customer"}
        items={menuItems}
        onLogout={handleLogout}
      />
    </View>
  );
}

const ALL = "All";

// One tappable pill, used for categories, sorting and filters
function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label}${selected ? ", selected" : ""}`}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.bg },
    header: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: t.surface,
      paddingHorizontal: 12,
      paddingBottom: 10,
      borderBottomWidth: 1,
      borderBottomColor: t.border,
    },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: t.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    headerTitle: { flex: 1, alignItems: "center", paddingHorizontal: 8 },
    logoBox: {
      backgroundColor: "#ffffff",
      borderRadius: 10,
      paddingHorizontal: 6,
    },
    logo: { width: 130, height: 42 },
    welcome: { color: t.textMuted, marginTop: 2, fontSize: 12 },
    badge: {
      position: "absolute",
      top: -2,
      right: -2,
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      paddingHorizontal: 5,
      backgroundColor: t.danger,
      alignItems: "center",
      justifyContent: "center",
    },
    badgeText: { color: "#ffffff", fontSize: 11, fontWeight: "bold" },
    listContent: { paddingHorizontal: 6, paddingBottom: 90 },
    column: { paddingHorizontal: 0 },
    filler: { flex: 1, margin: 6 },
    searchRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginHorizontal: 6,
      marginTop: 12,
    },
    filterButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: t.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    filterBadge: {
      position: "absolute",
      top: -2,
      right: -2,
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: t.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    filterBadgeText: { color: "#ffffff", fontSize: 11, fontWeight: "bold" },
    searchBox: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: t.surface,
      paddingHorizontal: 14,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: t.border,
    },
    searchInput: {
      flex: 1,
      paddingVertical: 10,
      fontSize: 15,
      color: t.text,
    },
    chipRow: { paddingHorizontal: 6, paddingTop: 12, gap: 8 },
    chip: {
      paddingHorizontal: 16,
      minHeight: 44,
      justifyContent: "center",
      borderRadius: 22,
      borderWidth: 1,
      borderColor: t.border,
      backgroundColor: t.surface,
    },
    chipSelected: { backgroundColor: t.primary, borderColor: t.primary },
    chipText: { color: t.primaryDark, fontWeight: "600", fontSize: 13 },
    chipTextSelected: { color: "#ffffff" },
    headingRow: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 10,
      marginHorizontal: 8,
      marginTop: 16,
      marginBottom: 4,
    },
    sectionHeading: { fontSize: 20, fontWeight: "800", color: t.text },
    sectionCount: { fontSize: 13, color: t.textMuted, flex: 1 },
    clearFilters: { fontSize: 13, color: t.primaryDark, fontWeight: "700" },
    addProductButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: t.primary,
      marginHorizontal: 6,
      marginTop: 8,
      paddingVertical: 12,
      borderRadius: 10,
    },
    buttonText: { color: "#ffffff", fontWeight: "bold" },
    toast: {
      position: "absolute",
      left: 14,
      right: 14,
      bottom: 24,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      backgroundColor: "#263238",
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 16,
      elevation: 6,
    },
    toastText: { flex: 1, color: "#ffffff", fontSize: 14 },
    toastAction: { color: "#80cbc4", fontWeight: "bold", fontSize: 13 },
  });
