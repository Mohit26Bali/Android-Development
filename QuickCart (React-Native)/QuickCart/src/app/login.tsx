import { useState, useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import { router } from "expo-router";
import { login } from "../services/authService";
import { Text, TextInput } from "../components/themed";
import { useTheme, type Theme } from "../theme";

export default function LoginScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) {
      Alert.alert("Validation", "Enter email and password");
      return;
    }

    try {
      setLoading(true);

      const result = await login({
        email: email.trim(),
        password,
      });

      console.log("Login successful");
      console.log("User:", result.name);
      console.log("Role:", result.role);

      router.replace("/products" as never);
    } catch (error) {
      Alert.alert(
        "Login Failed",
        error instanceof Error ? error.message : "Something went wrong",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/images/quickcart-logo.png")}
        style={styles.logo}
        resizeMode="contain"
        accessibilityLabel="QuickCart"
      />
      <Text style={styles.subtitle}>Sign in to continue</Text>

      <TextInput
        style={styles.input}
        placeholder="Email address"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <Pressable
        style={styles.loginButton}
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.buttonText}>Login</Text>
        )}
      </Pressable>
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: "center",
      padding: 24,
      backgroundColor: t.bg,
    },
    logo: {
      width: 240,
      height: 100,
      alignSelf: "center",
    },
    subtitle: {
      fontSize: 16,
      color: t.textMuted,
      textAlign: "center",
      marginBottom: 30,
      marginTop: 8,
    },
    input: {
      backgroundColor: t.surface,
      padding: 15,
      borderRadius: 8,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: t.border,
      fontSize: 16,
    },
    loginButton: {
      backgroundColor: t.primary,
      padding: 16,
      borderRadius: 8,
      alignItems: "center",
    },
    buttonText: {
      color: "#ffffff",
      fontSize: 18,
      fontWeight: "bold",
    },
  });
