import { useState } from "react"; // useState hook keeps the cart items in state.
import { ScrollView, Text, StyleSheet, Button, View } from "react-native"; // UI building blocks from react-native; ScrollView lets the screen scroll when the cards are taller than the screen.
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/types/product";
import type { CartItem } from "@/types/cart";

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

export default function HomeScreen() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // total number of units in the cart
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // total price of everything in the cart
  const grandTotal = cartItems.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0,
  );

  function handleAddToCart(product: Product) {
    setCartItems((previousItems) => {
      const existingItem = previousItems.find(
        (item) => item.product.id === product.id,
      );

      if (existingItem) {
        if (existingItem.quantity >= product.stockQuantity) {
          return previousItems;
        }

        return previousItems.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      return [...previousItems, { product, quantity: 1 }];
    });
  }

  function decreaseQuantity(productId: number) {
    setCartItems((previousItems) =>
      previousItems
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  function increaseQuantity(productId: number) {
    setCartItems((previousItems) =>
      previousItems.map((item) =>
        item.product.id === productId &&
        item.quantity < item.product.stockQuantity
          ? { ...item, quantity: item.quantity + 1 }
          : item,
      ),
    );
  }

  function removeFromCart(productId: number) {
    setCartItems((previousItems) =>
      previousItems.filter((item) => item.product.id !== productId),
    );
  }

  return (
    // main container for the app
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
    >
      <Text style={styles.title}>QuickCart Product Catalogue</Text>
      <Text style={styles.summary}>Cart: {cartCount}</Text>

      {cartItems.map((item) => (
        <View key={item.product.id} style={styles.cartRow}>
          <Text style={styles.cartName}>{item.product.name}</Text>
          <Button title="-" onPress={() => decreaseQuantity(item.product.id)} />
          <Text style={styles.cartQuantity}>{item.quantity}</Text>
          <Button title="+" onPress={() => increaseQuantity(item.product.id)} />
          <View style={styles.removeButton}>
            <Button
              title="Remove"
              color="#c62828"
              onPress={() => removeFromCart(item.product.id)}
            />
          </View>
        </View>
      ))}

      {cartItems.length > 0 && (
        <Text style={styles.summary}>Total: ₹{grandTotal.toFixed(2)}</Text>
      )}

      <Text style={styles.title}>QuickCart Product Cards</Text>

      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onAddToCart={() => handleAddToCart(product)}
        />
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

  summary: {
    fontSize: 24,
    marginBottom: 25,
  },

  cartRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 10,
  },

  cartName: {
    flex: 1,
    fontSize: 16,
  },

  removeButton: {
    marginLeft: 12,
  },

  cartQuantity: {
    fontSize: 18,
    marginHorizontal: 12,
  },
});
