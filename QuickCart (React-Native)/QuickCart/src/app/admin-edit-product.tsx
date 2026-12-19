import { router, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import AdminProductForm from "../components/AdminProductForm";

export default function AdminEditProductScreen() {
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#f5f5f5",
  },
  message: {
    marginBottom: 16,
    color: "#d32f2f",
    fontSize: 16,
  },
  button: {
    backgroundColor: "#00796b",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
});
