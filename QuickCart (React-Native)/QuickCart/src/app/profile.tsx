import { useCallback, useEffect, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { router, useFocusEffect } from "expo-router";

import {
  getCustomerProfile,
  updateCustomerProfile,
  type CustomerProfile,
} from "@/services/customerService";
import { getAddresses } from "@/services/addressService";
import type { Address } from "@/types/address";

export default function ProfileScreen() {
  const [profile, setProfile] = useState<CustomerProfile | null>(null);

  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");

  // The default delivery address, from the saved-addresses list.
  // undefined = still loading, null = the customer has none yet.
  const [defaultAddress, setDefaultAddress] = useState<
    Address | null | undefined
  >(undefined);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load customer profile from backend
  async function loadProfile() {
    try {
      setLoading(true);
      setError(null);

      const data = await getCustomerProfile();

      setProfile(data);
      setName(data.name);
      setPhoneNumber(data.phoneNumber ?? "");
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

  // Read the default address every time this screen comes into view, so a
  // change made on the Addresses screen shows here when you come back
  useFocusEffect(
    useCallback(() => {
      async function loadDefaultAddress() {
        try {
          const list = await getAddresses();
          setDefaultAddress(list.find((a) => a.defaultAddress) ?? null);
        } catch {
          // The rest of the profile still works without it
          setDefaultAddress(null);
        }
      }

      loadDefaultAddress();
    }, []),
  );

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
        disabled={saving}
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

      {/* Default delivery address: read only. It is managed on the Addresses screen */}
      <Text style={styles.label}>Default Delivery Address</Text>

      <View style={styles.addressCard}>
        {defaultAddress === undefined ? (
          <Text style={styles.helperText}>Loading...</Text>
        ) : defaultAddress === null ? (
          <Text style={styles.addressEmpty}>
            You have not saved a delivery address yet.
          </Text>
        ) : (
          <>
            <Text style={styles.addressName}>
              {defaultAddress.recipientName} · {defaultAddress.addressType}
            </Text>
            <Text style={styles.addressLine}>
              {defaultAddress.addressLine1}
            </Text>
            {defaultAddress.addressLine2 ? (
              <Text style={styles.addressLine}>
                {defaultAddress.addressLine2}
              </Text>
            ) : null}
            <Text style={styles.addressLine}>
              {defaultAddress.city}, {defaultAddress.state}{" "}
              {defaultAddress.pinCode}
            </Text>
            <Text style={styles.addressLine}>
              Phone: {defaultAddress.phoneNumber}
            </Text>
          </>
        )}

        <Pressable
          style={styles.manageButton}
          onPress={() => router.push("/addresses" as never)}
          disabled={saving}
        >
          <Text style={styles.manageText}>
            {defaultAddress ? "Manage addresses →" : "Add an address →"}
          </Text>
        </Pressable>
      </View>

      {/* Save Button */}
      <Pressable
        style={[styles.saveButton, saving && styles.disabledButton]}
        onPress={handleSave}
        disabled={saving}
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
        disabled={saving}
      >
        <Text style={styles.cancelText}>Reset Changes</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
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
    backgroundColor: "#f5f5f5",
  },
  heading: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#00695c",
    marginTop: 20,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: "#666666",
    marginBottom: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#333333",
    marginTop: 18,
    marginBottom: 7,
  },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cccccc",
    borderRadius: 8,
    padding: 13,
    fontSize: 16,
  },
  addressCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#b2dfdb",
    borderRadius: 8,
    padding: 14,
  },
  addressName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#00695c",
    marginBottom: 4,
  },
  addressLine: {
    fontSize: 15,
    color: "#333333",
    lineHeight: 21,
  },
  addressEmpty: {
    color: "#777777",
  },
  manageButton: {
    alignSelf: "flex-end",
    marginTop: 10,
  },
  manageText: {
    color: "#00796b",
    fontWeight: "bold",
  },
  readOnlyInput: {
    backgroundColor: "#eaeaea",
    color: "#666666",
  },
  helperText: {
    fontSize: 12,
    color: "#777777",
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
    backgroundColor: "#00796b",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 30,
  },
  retryButton: {
    backgroundColor: "#00796b",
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
    color: "#d32f2f",
    fontWeight: "bold",
  },
  loadingText: {
    marginTop: 12,
    color: "#555555",
  },
  error: {
    color: "#d32f2f",
    fontSize: 16,
    textAlign: "center",
  },
  disabledButton: {
    opacity: 0.5,
  },
});
