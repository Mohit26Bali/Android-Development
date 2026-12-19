import { View, Text, StyleSheet, Image, Pressable } from "react-native";
import type { Product } from "../types/product";

type ProductCardProps = {
  product: Product;
  onAddToCart: (product: Product) => void;
  showAddToCart?: boolean; // false for admins: they manage orders, they do not shop
  onEdit?: (product: Product) => void; // admin: shows an Edit button
  onDelete?: (product: Product) => void; // admin: shows a Delete button
};

export default function ProductCard({
  product,
  onAddToCart,
  showAddToCart = true,
  onEdit,
  onDelete,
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
      {product.description !== "" && (
        <Text style={styles.description}>{product.description}</Text>
      )}

      {/* One feature per line. A product with no features shows nothing here */}
      {product.features.length > 0 && (
        <View style={styles.featuresBox}>
          <Text style={styles.featuresTitle}>Features</Text>

          {product.features.map((feature, index) => (
            <Text key={`${feature}-${index}`} style={styles.featureItem}>
              • {feature}
            </Text>
          ))}
        </View>
      )}

      {showAddToCart && (
        <Pressable
          style={[styles.button, outOfStock && styles.disabledButton]}
          disabled={outOfStock}
          onPress={() => onAddToCart(product)}
        >
          <Text style={styles.buttonText}>
            {outOfStock ? "Out of Stock" : "Add to Cart"}
          </Text>
        </Pressable>
      )}

      {(onEdit || onDelete) && (
        <View style={styles.adminRow}>
          {onEdit && (
            <Pressable
              style={styles.editButton}
              onPress={() => onEdit(product)}
            >
              <Text style={styles.editText}>Edit</Text>
            </Pressable>
          )}

          {onDelete && (
            <Pressable
              style={styles.deleteButton}
              onPress={() => onDelete(product)}
            >
              <Text style={styles.deleteText}>Delete</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  adminRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  editButton: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: "#00796b",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  editText: {
    color: "#00796b",
    fontWeight: "bold",
  },
  deleteButton: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: "#d32f2f",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  deleteText: {
    color: "#d32f2f",
    fontWeight: "bold",
  },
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
  featuresBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
    backgroundColor: "#ffffff",
  },
  featuresTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#00695c",
    marginBottom: 4,
  },
  featureItem: {
    fontSize: 14,
    color: "#333333",
    lineHeight: 20,
  },
  button: {
    backgroundColor: "#00796b",
    padding: 12,
    marginTop: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  disabledButton: {
    backgroundColor: "#999999",
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
});
