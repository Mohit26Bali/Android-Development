import { View, Text, StyleSheet } from "react-native";

type ProductCardProps = {
  productName: string;
  price: number;
  category: string;
  description: string;
  features: string[];
  stockQuantity: number;
};

export default function ProductCard({
  productName,
  price,
  category,
  description,
  features, 
  stockQuantity,
  
}: ProductCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.productName}>{productName}</Text>

      <Text style={styles.price}>₹{price.toFixed(2)}</Text>

      <Text style={styles.stock}>Stock Available: {stockQuantity}</Text>

      <Text style = {styles.category}>Category: {category}</Text>

      <Text style={styles.description}>Description: {description}</Text>

      <Text style={styles.features}>Features: {features.join(", ")}</Text>
    </View>
  );
}

// Component styling
const styles = StyleSheet.create({
  card: {
    backgroundColor: "#e0f2f1",
    padding: 16,
    margin: 10,
    borderRadius: 10,
    elevation: 3,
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
});

