import { useEffect, useState, useMemo } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";

import { router } from "expo-router";

import {
  getCustomerProfile,
  updateCustomerProfile,
  type CustomerProfile,
} from "../services/customerService";

import {
  authenticateWithBiometrics,
  getBiometricStatus,
} from "../services/biometricService";

import {
  isBiometricEnabled,
  setBiometricEnabled,
} from "../services/biometricPreference";
import { Text, TextInput } from "../components/themed";
import { useTheme, type Theme } from "../theme";

export default function ProfileScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const [profile, setProfile] = useState<CustomerProfile | null>(null);

  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [biometricLoading, setBiometricLoading] = useState(false);

  const [biometricEnabled, setBiometricEnabledState] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // Load customer profile and biometric preference
  async function loadProfile() {
    try {
      setLoading(true);
      setError(null);

      const [data, biometricPreference] = await Promise.all([
        getCustomerProfile(),
        isBiometricEnabled(),
      ]);

      setProfile(data);
      setName(data.name);
      setPhoneNumber(data.phoneNumber ?? "");
      setBiometricEnabledState(biometricPreference);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load customer profile.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  // Enable or disable biometric unlock
  async function handleBiometricToggle(value: boolean) {
    if (biometricLoading) {
      return;
    }

    try {
      setBiometricLoading(true);

      if (value) {
        const status = await getBiometricStatus();

        if (!status.biometricAvailable) {
          Alert.alert("Biometrics Unavailable", status.message);
          return;
        }

        const authenticated = await authenticateWithBiometrics();

        if (!authenticated) {
          Alert.alert(
            "Authentication Failed",
            "Biometric verification was unsuccessful. Biometric unlock has not been enabled.",
          );
          return;
        }

        await setBiometricEnabled(true);
        setBiometricEnabledState(true);

        Alert.alert(
          "Success",
          "Biometric unlock has been enabled for QuickCart.",
        );
      } else {
        await setBiometricEnabled(false);
        setBiometricEnabledState(false);

        Alert.alert(
          "Biometric Unlock Disabled",
          "You can continue using QuickCart with your normal login session.",
        );
      }
    } catch (err) {
      Alert.alert(
        "Biometric Settings Error",
        err instanceof Error
          ? err.message
          : "Unable to update biometric settings.",
      );
    } finally {
      setBiometricLoading(false);
    }
  }

  // Validate and update customer profile
  async function handleSave() {
    const trimmedName = name.trim();
    const trimmedPhone = phoneNumber.trim();

    if (!trimmedName) {
      Alert.alert("Validation Error", "Customer name is required.");
      return;
    }

    if (trimmedName.length > 100) {
      Alert.alert("Validation Error", "Name cannot exceed 100 characters.");
      return;
    }

    if (!trimmedPhone) {
      Alert.alert("Validation Error", "Phone number is required.");
      return;
    }

    if (!/^[+]?[0-9()\-\s]{7,20}$/.test(trimmedPhone)) {
      Alert.alert("Validation Error", "Enter a valid phone number.");
      return;
    }

    try {
      setSaving(true);

      const updatedProfile = await updateCustomerProfile({
        name: trimmedName,
        phoneNumber: trimmedPhone,
      });

      setProfile(updatedProfile);
      setName(updatedProfile.name);
      setPhoneNumber(updatedProfile.phoneNumber ?? "");

      Alert.alert("Success", "Your profile has been updated successfully.");
    } catch (err) {
      Alert.alert(
        "Update Failed",
        err instanceof Error ? err.message : "Unable to update your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#00796b" />
        <Text style={styles.loadingText}>Loading your profile...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>

        <Pressable style={styles.retryButton} onPress={loadProfile}>
          <Text style={styles.buttonText}>Retry</Text>
        </Pressable>

        <Pressable
          style={styles.homeButton}
          onPress={() => router.replace("/products")}
        >
          <Text style={styles.buttonText}>Back to Products</Text>
        </Pressable>
      </View>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Navigation */}
      <Pressable
        style={styles.homeButton}
        onPress={() => router.replace("/products")}
        disabled={saving || biometricLoading}
      >
        <Text style={styles.buttonText}>← Back to Products</Text>
      </Pressable>

      <Text style={styles.heading}>My Profile 👤</Text>

      <Text style={styles.subtitle}>
        View and update your personal information.
      </Text>

      {/* Customer Name */}
      <Text style={styles.label}>Full Name *</Text>

      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Enter your name"
        autoCapitalize="words"
        maxLength={100}
        editable={!saving}
      />

      {/* Email - Read Only */}
      <Text style={styles.label}>Email Address</Text>

      <TextInput
        style={[styles.input, styles.readOnlyInput]}
        value={profile.email}
        editable={false}
      />

      <Text style={styles.helperText}>
        Your registered email address cannot be changed here.
      </Text>

      {/* Phone Number */}
      <Text style={styles.label}>Phone Number *</Text>

      <TextInput
        style={styles.input}
        value={phoneNumber}
        onChangeText={setPhoneNumber}
        placeholder="Enter your phone number"
        keyboardType="phone-pad"
        maxLength={20}
        editable={!saving}
      />

      {/* Biometric Unlock */}
      <View style={styles.biometricCard}>
        <View style={styles.biometricHeader}>
          <View style={styles.biometricTextContainer}>
            <Text style={styles.biometricHeading}>Biometric Unlock 🔐</Text>

            <Text style={styles.biometricDescription}>
              Use your fingerprint or Face ID to unlock QuickCart.
            </Text>
          </View>

          <Switch
            value={biometricEnabled}
            onValueChange={handleBiometricToggle}
            disabled={biometricLoading || saving}
            trackColor={{
              false: "#cccccc",
              true: "#80cbc4",
            }}
            thumbColor={biometricEnabled ? "#00796b" : "#f4f3f4"}
          />
        </View>

        {biometricLoading && (
          <View style={styles.biometricStatus}>
            <ActivityIndicator size="small" color="#00796b" />
            <Text style={styles.helperText}>
              Verifying biometric settings...
            </Text>
          </View>
        )}

        <Text style={styles.biometricStatusText}>
          Status: {biometricEnabled ? "Enabled" : "Disabled"}
        </Text>
      </View>

      {/* Save Button */}
      <Pressable
        style={[styles.saveButton, saving && styles.disabledButton]}
        onPress={handleSave}
        disabled={saving || biometricLoading}
      >
        <Text style={styles.buttonText}>
          {saving ? "Saving..." : "Save Changes"}
        </Text>
      </Pressable>

      {/* Cancel Button */}
      <Pressable
        style={styles.cancelButton}
        onPress={() => {
          setName(profile.name);
          setPhoneNumber(profile.phoneNumber ?? "");
        }}
        disabled={saving || biometricLoading}
      >
        <Text style={styles.cancelText}>Reset Changes</Text>
      </Pressable>
    </ScrollView>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: t.bg,
    },
    content: {
      padding: 20,
      paddingBottom: 40,
    },
    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
      backgroundColor: t.bg,
    },
    heading: {
      fontSize: 26,
      fontWeight: "bold",
      color: t.primaryDark,
      marginTop: 20,
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 15,
      color: t.textMuted,
      marginBottom: 20,
    },
    label: {
      fontSize: 15,
      fontWeight: "bold",
      color: t.text,
      marginTop: 18,
      marginBottom: 7,
    },
    input: {
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.border,
      borderRadius: 8,
      padding: 13,
      fontSize: 16,
    },
    readOnlyInput: {
      backgroundColor: t.border,
      color: t.textMuted,
    },
    helperText: {
      fontSize: 12,
      color: t.textMuted,
      marginTop: 5,
    },
    homeButton: {
      backgroundColor: "#1565c0",
      padding: 12,
      borderRadius: 8,
      alignItems: "center",
      marginBottom: 10,
    },
    saveButton: {
      backgroundColor: t.primary,
      padding: 15,
      borderRadius: 8,
      alignItems: "center",
      marginTop: 30,
    },
    retryButton: {
      backgroundColor: t.primary,
      padding: 12,
      borderRadius: 8,
      marginTop: 15,
      minWidth: 120,
      alignItems: "center",
    },
    cancelButton: {
      padding: 15,
      alignItems: "center",
      marginTop: 8,
    },
    buttonText: {
      color: "#ffffff",
      fontWeight: "bold",
      fontSize: 16,
    },
    cancelText: {
      color: t.danger,
      fontWeight: "bold",
    },
    loadingText: {
      marginTop: 12,
      color: t.textMuted,
    },
    error: {
      color: t.danger,
      fontSize: 16,
      textAlign: "center",
    },
    disabledButton: {
      opacity: 0.5,
    },
    biometricCard: {
      backgroundColor: t.surface,
      padding: 16,
      borderRadius: 10,
      marginTop: 25,
      borderWidth: 1,
      borderColor: t.border,
    },
    biometricHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    biometricTextContainer: {
      flex: 1,
      paddingRight: 10,
    },
    biometricHeading: {
      fontSize: 17,
      fontWeight: "bold",
      color: t.primaryDark,
    },
    biometricDescription: {
      fontSize: 13,
      color: t.textMuted,
      marginTop: 6,
      lineHeight: 19,
    },
    biometricStatus: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 12,
    },
    biometricStatusText: {
      marginTop: 12,
      fontSize: 13,
      color: t.textMuted,
    },
  });
