import { useState } from "react"; // useState hook is imported to manage the state of the quantity variable in the App component.
import { ScrollView, Text, StyleSheet, Button, View } from "react-native"; // UI building blocks from react-native; ScrollView lets the screen scroll when the cards are taller than the screen.
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/types/product";

// Product data (later this will come from the QuickCart backend)
const products: Product[] = [
  {
    id: 1,
    name: "boAt Stone 193 Pro",
    price: 1299,
    category: "Audio",
    stockQuantity: 40,
    description: "Portable Bluetooth speaker with 5W signature sound.",
    features: ["Bluetooth connectivity", "Portable design"],
    imageUrl:
      "https://cdn.shopify.com/s/files/1/0057/8938/4802/files/S190PRO_FI_Black_01.jpg?v=1737614696",
  },
  {
    id: 2,
    name: "boAt Rockerz 650 Pro",
    price: 3299,
    category: "Audio",
    stockQuantity: 35,
    description: "Wireless Bluetooth headphones for everyday listening.",
    features: ["Wireless connectivity", "Built-in microphone"],
    imageUrl:
      "https://cdn.shopify.com/s/files/1/0057/8938/4802/files/mainimage_458147a3-eabc-4816-a1c0-429c950422ad.png?v=1741067646",
  },
];

export default function App() {
  // state variable to hold the quantity of products
  const [quantity, setQuantity] = useState(0);

  // call back function to increase quantity
  const increaseQuantity = () => {
    setQuantity(quantity + 1);
  };

  // call back function to decrease quantity, ensuring it doesn't go below 0
  const decreaseQuantity = () => {
    if (quantity > 0) {
      setQuantity(quantity - 1);
    }
  };

  return (
    // main container for the app
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
    >
      <Text style={styles.title}>QuickCart Product Catalogue</Text>

      <Text style={styles.title}>QuickCart Quantity Selector</Text>
      <Text style={styles.quantity}>Quantity: {quantity}</Text>
      <Button title="Increase Quantity" onPress={increaseQuantity} />
      <View style={styles.space} />
      <Button title="Decrease Quantity" onPress={decreaseQuantity} />

      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },

  container: {
    alignItems: "center",
    padding: 20,
  },

  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "teal",
    marginBottom: 30,
  },

  quantity: {
    fontSize: 24,
    marginBottom: 25,
  },

  space: {
    height: 15,
  },
});
