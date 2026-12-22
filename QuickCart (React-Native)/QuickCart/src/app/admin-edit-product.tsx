import { router, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import AdminProductForm from "../components/AdminProductForm";
import { useMemo } from "react";
import { Text } from "../components/themed";
import { useTheme, type Theme } from "../theme";

export default function AdminEditProductScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const { productId } = useLocalSearchParams<{ productId?: string }>();
  const parsedProductId = Number(productId);

  if (
    !productId ||
    !Number.isSafeInteger(parsedProductId) ||
    parsedProductId <= 0
  ) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>A valid product ID is required.</Text>
        <Pressable style={styles.button} onPress={() => router.back()}>
          <Text style={styles.buttonText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return <AdminProductForm mode="edit" productId={parsedProductId} />;
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
      backgroundColor: t.bg,
    },
    message: {
      marginBottom: 16,
      color: t.danger,
      fontSize: 16,
    },
    button: {
      backgroundColor: t.primary,
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 8,
    },
    buttonText: {
      color: "#ffffff",
      fontWeight: "bold",
    },
  });
