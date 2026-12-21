import { Stack } from "expo-router";

// Every screen is registered INSIDE the <Stack>. A Stack.Screen placed outside it
// crashes the app with "The name prop on the Screen component may only be used
// when it is inside a Layout route".
//
// The startup check (login or fingerprint) is NOT here. It lives in index.tsx,
// the first screen, where the navigator is already running.
export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="login"
        options={{
          title: "Login",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="biometric-unlock"
        options={{ title: "Biometric Unlock", headerShown: false }}
      />
      <Stack.Screen
        name="notification-test"
        options={{ title: "Notification Test" }}
      />

      <Stack.Screen
        name="products"
        options={{
          title: "QuickCart",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="cart"
        options={{
          title: "Shopping Cart",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="orders"
        options={{
          title: "My Orders",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="order-details"
        options={{
          title: "Order Details",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="profile"
        options={{
          title: "My Profile",
        }}
      />

      <Stack.Screen
        name="admin-create-product"
        options={{
          title: "Add Product",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="admin-edit-product"
        options={{
          title: "Edit Product",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="admin-delete-product"
        options={{
          title: "Delete Product",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="admin-orders"
        options={{
          title: "Admin Orders",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="admin-order-details"
        options={{
          title: "Admin Order Details",
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="index"
        options={{
          headerShown: false,
        }}
      />

      <Stack.Screen
        name="addresses"
        options={{ title: "My Addresses", headerShown: false }}
      />

      <Stack.Screen
        name="analytics"
        options={{ title: "My Analytics", headerShown: false }}
      />

      <Stack.Screen
        name="admin-analytics"
        options={{ title: "Admin Analytics", headerShown: false }}
      />
    </Stack>
  );
}
