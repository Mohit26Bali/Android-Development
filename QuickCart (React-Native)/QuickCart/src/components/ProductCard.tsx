import { View, Text, StyleSheet, Image, Pressable } from "react-native";
import type { Product } from "../types/product";

type ProductCardProps = {
  product: Product;
  onAddToCart: (product: Product) => void;
};

export default function ProductCard({
  product,
  onAddToCart,
}: ProductCardProps) {
  const outOfStock = product.stockQuantity <= 0;

  return (
    <View style={styles.card}>
      <Text style={styles.productName}>{product.name}</Text>
      {product.imageUrl ? (
        <Image style={styles.image} source={{ uri: product.imageUrl }} />
      ) : null}
      <Text style={styles.price}>₹{product.price.toFixed(2)}</Text>
      <Text style={styles.stock}>Stock Available: {product.stockQuantity}</Text>
      <Text style={styles.category}>Category: {product.category}</Text>
      <Text style={styles.description}>Description: {product.description}</Text>
      <Text style={styles.features}>
        Features: {product.features.join(", ")}
      </Text>

      <Pressable
        style={[styles.button, outOfStock && styles.disabledButton]}
        disabled={outOfStock}
        onPress={() => onAddToCart(product)}
      >
        <Text style={styles.buttonText}>
          {outOfStock ? "Out of Stock" : "Add to Cart"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "100%",
    backgroundColor: "#e0f2f1",
    padding: 16,
    margin: 10,
    borderRadius: 10,
    elevation: 3,
  },
  image: {
    width: "100%",
    height: 200,
    resizeMode: "cover",
    borderRadius: 10,
  },
  productName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#00695c",
  },
  price: {
    fontSize: 20,
    marginTop: 10,
    fontWeight: "bold",
  },
  stock: {
    fontSize: 14,
    marginTop: 8,
    color: "green",
  },
  category: {
    fontSize: 14,
    marginTop: 8,
  },
  description: {
    fontSize: 14,
    marginTop: 8,
  },
  features: {
    fontSize: 14,
    marginTop: 8,
  },
    button: {
    backgroundColor: '#00796b',
    padding: 12,
    marginTop: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#999999',
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
});
