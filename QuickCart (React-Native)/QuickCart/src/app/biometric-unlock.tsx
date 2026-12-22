import { useState, useMemo } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import { router } from "expo-router";

import { authenticateWithBiometrics } from "../services/biometricService";
import { Text } from "../components/themed";
import { useTheme, type Theme } from "../theme";

export default function BiometricUnlockScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const [loading, setLoading] = useState(false);

  async function handleBiometricUnlock() {
    if (loading) {
      return;
    }

    try {
      setLoading(true);

      const authenticated = await authenticateWithBiometrics();

      if (authenticated) {
        router.replace("/products");
      } else {
        Alert.alert(
          "Authentication Unsuccessful",
          "Biometric verification was cancelled or unsuccessful. Please try again or use normal login.",
        );
      }
    } catch (error) {
      Alert.alert(
        "Authentication Error",
        error instanceof Error ? error.message : "Unable to authenticate.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleNormalLogin() {
    router.replace("/login");
  }

  return (
    <View style={styles.container}>
      <Text style={styles.icon}>🔐</Text>

      <Text style={styles.heading}>QuickCart Locked</Text>

      <Text style={styles.description}>
        Verify your identity using your fingerprint or Face ID to access your
        QuickCart account.
      </Text>

      <Pressable
        style={[styles.unlockButton, loading && styles.disabledButton]}
        onPress={handleBiometricUnlock}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.buttonText}>Unlock with Biometrics</Text>
        )}
      </Pressable>

      <Pressable
        style={styles.loginButton}
        onPress={handleNormalLogin}
        disabled={loading}
      >
        <Text style={styles.loginText}>Use Email and Password Instead</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 28,
      backgroundColor: t.bg,
    },
    icon: {
      fontSize: 58,
      marginBottom: 20,
    },
    heading: {
      fontSize: 28,
      fontWeight: "bold",
      color: t.primaryDark,
      marginBottom: 14,
      textAlign: "center",
    },
    description: {
      fontSize: 16,
      color: t.textMuted,
      textAlign: "center",
      lineHeight: 24,
      marginBottom: 32,
    },
    unlockButton: {
      width: "100%",
      backgroundColor: t.primary,
      padding: 16,
      borderRadius: 8,
      alignItems: "center",
    },
    buttonText: {
      color: "#ffffff",
      fontSize: 17,
      fontWeight: "bold",
    },
    loginButton: {
      padding: 16,
      marginTop: 16,
    },
    loginText: {
      color: "#1565c0",
      fontSize: 15,
      fontWeight: "600",
      textAlign: "center",
    },
    disabledButton: {
      opacity: 0.6,
    },
  });
