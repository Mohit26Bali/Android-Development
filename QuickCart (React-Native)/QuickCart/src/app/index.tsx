import { useState } from "react"; // useState hook is imported to manage the state of the quantity variable in the App component.
import ProductCard from "@/components/ProductCard";
import { View, Text, StyleSheet, Button } from "react-native"; // View, Text, StyleSheet, and Button components are imported from react-native to create the UI elements in the App component.

export default function App() {

// state variable to hold the quantity of products
  const [quantity, setQuantity] = useState(0);

  // call back function to increase quantity
  const increaseQuantity = () => {
    setQuantity(quantity + 1);
  };
// call back function to decrease quantity, ensuring it doesn't go below 1
  const decreaseQuantity = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  return (
    // main container for the app
    <View style={styles.container}>
      <Text style={styles.title}>QuickCart Product Catalogue</Text>

      <Text style={styles.title}>QuickCart Quantity Selector</Text>
      <Text style={styles.quantity}>Quantity: {quantity}</Text>
      <Button title="Increase Quantity" onPress={increaseQuantity} />
      <View style={styles.space} />
      <Button title="Decrease Quantity" onPress={decreaseQuantity} />

      <ProductCard
        productName="boAt Stone 193 Pro"
        price={1299}
        category="Audio"
        stockQuantity={40}
        description="Portable Bluetooth speaker with 5W signature sound."
        features={["Bluetooth connectivity", "Portable design"]}
      />

      <ProductCard
        productName="boAt Rockerz 650 Pro"
        price={3299}
        category="Audio"
        stockQuantity={35}
        description="Wireless Bluetooth headphones for everyday listening."
        features={["Wireless connectivity", "Built-in microphone"]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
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
