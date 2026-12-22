import { useEffect, useState, useMemo } from "react";

import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import { router, useLocalSearchParams } from "expo-router";

import { SessionExpiredError } from "../services/api";
import { deleteProduct, getProduct } from "../services/productService";
import { endSession } from "../services/session";

import type { Product } from "../types/product";
import { Text } from "../components/themed";
import { useTheme, type Theme } from "../theme";

export default function AdminDeleteProductScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const { productId: rawProductId } = useLocalSearchParams<{
    productId?: string;
  }>();
  const productId = Number(rawProductId);
  const validProductId =
    Boolean(rawProductId) && Number.isSafeInteger(productId) && productId > 0;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(validProductId);
  const [deleting, setDeleting] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [error, setError] = useState<string | null>(
    validProductId ? null : "A valid product ID is required.",
  );

  useEffect(() => {
    if (!validProductId) return;

    let active = true;

    async function loadProduct() {
      try {
        setLoading(true);
        setError(null);
        const loadedProduct = await getProduct(productId);
        if (active) setProduct(loadedProduct);
      } catch (err) {
        if (err instanceof SessionExpiredError) {
          await endSession();
          return;
        }

        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load the product.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProduct();
    return () => {
      active = false;
    };
  }, [loadAttempt, productId, validProductId]);

  async function handleDelete() {
    if (!product || deleting) return;

    try {
      setDeleting(true);
      setError(null);
      await deleteProduct(product.id);
      router.back();
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await endSession();
        return;
      }

      setError(
        err instanceof Error ? err.message : "Unable to delete the product.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back"
          style={styles.backButton}
          onPress={() => router.back()}
          disabled={deleting}
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.heading}>Delete Product</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#00796b" />
        </View>
      ) : product ? (
        <View style={styles.content}>
          {product.imageUrl ? (
            <Image
              source={{ uri: product.imageUrl }}
              style={styles.image}
              resizeMode="cover"
            />
          ) : null}
          <Text style={styles.productName}>{product.name}</Text>
          <Text style={styles.category}>Category: {product.category}</Text>
          <Text style={styles.warning}>
            This product will be removed from the catalogue and from customers'
            carts. Existing orders will keep their saved product details.
          </Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            style={[styles.deleteButton, deleting && styles.disabled]}
            onPress={handleDelete}
            disabled={deleting}
          >
            {deleting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>Delete product</Text>
            )}
          </Pressable>
          <Pressable
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={deleting}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.center}>
          <Text style={styles.error}>{error ?? "Product not found."}</Text>
          {validProductId ? (
            <Pressable
              style={styles.retryButton}
              onPress={() => setLoadAttempt((attempt) => attempt + 1)}
            >
              <Text style={styles.buttonText}>Retry</Text>
            </Pressable>
          ) : null}
        </View>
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
    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    content: {
      padding: 20,
    },
    image: {
      width: "100%",
      height: 190,
      borderRadius: 12,
      backgroundColor: t.border,
      marginBottom: 16,
    },
    productName: {
      fontSize: 22,
      fontWeight: "bold",
      color: t.text,
    },
    category: {
      color: t.textMuted,
      marginTop: 6,
    },
    warning: {
      marginTop: 20,
      marginBottom: 20,
      color: t.text,
      lineHeight: 22,
    },
    error: {
      color: t.danger,
      textAlign: "center",
      marginBottom: 14,
    },
    deleteButton: {
      minHeight: 48,
      backgroundColor: t.danger,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      padding: 14,
    },
    buttonText: {
      color: "#ffffff",
      fontWeight: "bold",
    },
    cancelButton: {
      alignItems: "center",
      padding: 14,
      marginTop: 6,
    },
    cancelText: {
      color: t.primaryDark,
      fontWeight: "bold",
    },
    retryButton: {
      backgroundColor: t.primary,
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 8,
    },
    disabled: {
      opacity: 0.6,
    },
  });
