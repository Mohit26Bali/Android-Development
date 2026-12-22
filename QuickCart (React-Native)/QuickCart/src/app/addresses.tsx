import { useCallback, useState, useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";

import {
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from "../services/addressService";

import type { Address, AddressRequest, AddressType } from "../types/address";
import { Text, TextInput } from "../components/themed";
import { useTheme, type Theme } from "../theme";

const emptyForm: AddressRequest = {
  recipientName: "",
  phoneNumber: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pinCode: "",
  addressType: "HOME",
  defaultAddress: false,
};

export default function AddressesScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const router = useRouter();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<AddressRequest>(emptyForm);

  const loadAddresses = async () => {
    try {
      setError("");
      const data = await getAddresses();
      setAddresses(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load addresses.",
      );
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadAddresses();
    }, []),
  );

  const updateField = (
    field: keyof AddressRequest,
    value: string | boolean,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      defaultAddress: addresses.length === 0,
    });
    setShowForm(true);
  };

  const openEditForm = (address: Address) => {
    setEditingId(address.id);

    setForm({
      recipientName: address.recipientName,
      phoneNumber: address.phoneNumber,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2 ?? "",
      city: address.city,
      state: address.state,
      pinCode: address.pinCode,
      addressType: address.addressType,
      defaultAddress: address.defaultAddress,
    });

    setShowForm(true);
  };

  const validateForm = (): boolean => {
    if (
      !form.recipientName.trim() ||
      !form.phoneNumber.trim() ||
      !form.addressLine1.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.pinCode.trim()
    ) {
      Alert.alert("Validation", "Please fill in all required fields.");
      return false;
    }

    if (!/^[+]?[0-9()\-\s]{7,20}$/.test(form.phoneNumber.trim())) {
      Alert.alert("Validation", "Please enter a valid phone number.");
      return false;
    }

    if (!/^[0-9]{6}$/.test(form.pinCode.trim())) {
      Alert.alert("Validation", "PIN code must contain exactly 6 digits.");
      return false;
    }

    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setSaving(true);

    try {
      const request: AddressRequest = {
        ...form,
        recipientName: form.recipientName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pinCode: form.pinCode.trim(),
      };

      if (editingId !== null) {
        await updateAddress(editingId, request);
        Alert.alert("Success", "Address updated successfully.");
      } else {
        await addAddress(request);
        Alert.alert("Success", "Address added successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadAddresses();
    } catch (err) {
      Alert.alert(
        "Error",
        err instanceof Error ? err.message : "Unable to save address.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (address: Address) => {
    Alert.alert(
      "Delete Address",
      `Are you sure you want to delete the address in ${address.city}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteAddress(address.id);
              await loadAddresses();
              Alert.alert("Success", "Address deleted successfully.");
            } catch (err) {
              Alert.alert(
                "Error",
                err instanceof Error
                  ? err.message
                  : "Unable to delete address.",
              );
            }
          },
        },
      ],
    );
  };

  const handleSetDefault = async (id: number) => {
    try {
      await setDefaultAddress(id);
      await loadAddresses();
      Alert.alert("Success", "Default address updated.");
    } catch (err) {
      Alert.alert(
        "Error",
        err instanceof Error
          ? err.message
          : "Unable to update default address.",
      );
    }
  };

  const renderInput = (
    label: string,
    field: keyof AddressRequest,
    placeholder: string,
    keyboardType: "default" | "phone-pad" | "number-pad" = "default",
    required = true,
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>
        {label}
        {required ? " *" : ""}
      </Text>

      <TextInput
        style={styles.input}
        value={form[field] as string}
        onChangeText={(value) => updateField(field, value)}
        placeholder={placeholder}
        keyboardType={keyboardType}
        autoCapitalize="words"
      />
    </View>
  );

  const renderAddress = (address: Address) => (
    <View key={address.id} style={styles.addressCard}>
      <View style={styles.addressHeader}>
        <Text style={styles.addressType}>{address.addressType}</Text>

        {address.defaultAddress && (
          <Text style={styles.defaultBadge}>DEFAULT</Text>
        )}
      </View>

      <Text style={styles.recipient}>{address.recipientName}</Text>
      <Text style={styles.addressText}>{address.phoneNumber}</Text>
      <Text style={styles.addressText}>{address.addressLine1}</Text>

      {!!address.addressLine2 && (
        <Text style={styles.addressText}>{address.addressLine2}</Text>
      )}

      <Text style={styles.addressText}>
        {address.city}, {address.state} - {address.pinCode}
      </Text>

      <View style={styles.actionRow}>
        <Pressable
          style={styles.smallButton}
          onPress={() => openEditForm(address)}
        >
          <Text style={styles.smallButtonText}>Edit</Text>
        </Pressable>

        <Pressable
          style={[styles.smallButton, styles.deleteButton]}
          onPress={() => handleDelete(address)}
        >
          <Text style={styles.smallButtonText}>Delete</Text>
        </Pressable>

        {!address.defaultAddress && (
          <Pressable
            style={[styles.smallButton, styles.defaultButton]}
            onPress={() => handleSetDefault(address.id)}
          >
            <Text style={styles.smallButtonText}>Set Default</Text>
          </Pressable>
        )}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>My Addresses</Text>

        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>← Back</Text>
        </Pressable>

        {loading ? (
          <ActivityIndicator size="large" color="#2563eb" />
        ) : (
          <>
            {!!error && (
              <View>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable style={styles.button} onPress={loadAddresses}>
                  <Text style={styles.buttonText}>Retry</Text>
                </Pressable>
              </View>
            )}

            {!showForm && (
              <Pressable style={styles.button} onPress={openAddForm}>
                <Text style={styles.buttonText}>+ Add New Address</Text>
              </Pressable>
            )}

            {showForm && (
              <View style={styles.formCard}>
                <Text style={styles.formHeading}>
                  {editingId !== null ? "Edit Address" : "Add New Address"}
                </Text>

                {renderInput("Recipient Name", "recipientName", "Full name")}
                {renderInput(
                  "Phone Number",
                  "phoneNumber",
                  "Mobile number",
                  "phone-pad",
                )}
                {renderInput(
                  "Address Line 1",
                  "addressLine1",
                  "House / Flat / Street",
                )}
                {renderInput(
                  "Address Line 2",
                  "addressLine2",
                  "Landmark (optional)",
                  "default",
                  false,
                )}
                {renderInput("City", "city", "City")}
                {renderInput("State", "state", "State")}
                {renderInput(
                  "PIN Code",
                  "pinCode",
                  "6-digit PIN code",
                  "number-pad",
                )}

                <Text style={styles.label}>Address Type</Text>

                <View style={styles.typeRow}>
                  {(["HOME", "OFFICE", "OTHER"] as AddressType[]).map(
                    (type) => (
                      <Pressable
                        key={type}
                        style={[
                          styles.typeButton,
                          form.addressType === type && styles.selectedType,
                        ]}
                        onPress={() => updateField("addressType", type)}
                      >
                        <Text
                          style={[
                            styles.typeText,
                            form.addressType === type &&
                              styles.selectedTypeText,
                          ]}
                        >
                          {type}
                        </Text>
                      </Pressable>
                    ),
                  )}
                </View>

                <Pressable
                  style={styles.checkboxRow}
                  onPress={() =>
                    updateField("defaultAddress", !form.defaultAddress)
                  }
                >
                  <Text style={styles.checkbox}>
                    {form.defaultAddress ? "☑" : "☐"}
                  </Text>
                  <Text style={styles.checkboxLabel}>
                    Set as default address
                  </Text>
                </Pressable>

                <Pressable
                  style={[styles.button, saving && styles.disabledButton]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  <Text style={styles.buttonText}>
                    {saving ? "Saving..." : "Save Address"}
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.cancelButton}
                  onPress={() => {
                    setShowForm(false);
                    setEditingId(null);
                  }}
                  disabled={saving}
                >
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              </View>
            )}

            {!showForm && addresses.length === 0 && !error && (
              <Text style={styles.emptyText}>
                No saved addresses. Add your first delivery address.
              </Text>
            )}

            {!showForm && addresses.map(renderAddress)}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: t.bg,
    },
    content: {
      padding: 18,
      paddingBottom: 40,
    },
    heading: {
      fontSize: 26,
      fontWeight: "bold",
      marginBottom: 12,
      color: t.text,
    },
    backButton: {
      marginBottom: 18,
    },
    backButtonText: {
      color: "#2563eb",
      fontSize: 16,
    },
    button: {
      backgroundColor: "#2563eb",
      padding: 14,
      borderRadius: 8,
      alignItems: "center",
      marginBottom: 16,
    },
    buttonText: {
      color: "#ffffff",
      fontWeight: "bold",
      fontSize: 15,
    },
    disabledButton: {
      opacity: 0.6,
    },
    addressCard: {
      backgroundColor: t.surface,
      padding: 16,
      borderRadius: 10,
      marginBottom: 14,
      elevation: 2,
    },
    addressHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    addressType: {
      fontWeight: "bold",
      color: t.text,
    },
    defaultBadge: {
      color: t.success,
      fontWeight: "bold",
      fontSize: 12,
    },
    recipient: {
      fontSize: 17,
      fontWeight: "bold",
      marginBottom: 5,
      color: t.text,
    },
    addressText: {
      fontSize: 14,
      color: t.textMuted,
      marginBottom: 3,
    },
    actionRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 14,
    },
    smallButton: {
      backgroundColor: "#2563eb",
      paddingVertical: 9,
      paddingHorizontal: 13,
      borderRadius: 6,
    },
    smallButtonText: {
      color: "#ffffff",
      fontWeight: "600",
    },
    deleteButton: {
      backgroundColor: t.danger,
    },
    defaultButton: {
      backgroundColor: t.success,
    },
    formCard: {
      backgroundColor: t.surface,
      padding: 16,
      borderRadius: 10,
      marginBottom: 18,
    },
    formHeading: {
      fontSize: 20,
      fontWeight: "bold",
      marginBottom: 16,
    },
    inputGroup: {
      marginBottom: 12,
    },
    label: {
      fontWeight: "600",
      marginBottom: 6,
      color: t.text,
    },
    input: {
      borderWidth: 1,
      borderColor: t.border,
      borderRadius: 7,
      padding: 11,
      fontSize: 15,
      backgroundColor: t.surface,
    },
    typeRow: {
      flexDirection: "row",
      gap: 8,
      marginTop: 8,
      marginBottom: 16,
    },
    typeButton: {
      borderWidth: 1,
      borderColor: t.border,
      borderRadius: 7,
      padding: 10,
    },
    selectedType: {
      backgroundColor: "#2563eb",
      borderColor: "#2563eb",
    },
    typeText: {
      color: t.text,
      fontWeight: "600",
    },
    selectedTypeText: {
      color: "#ffffff",
    },
    checkboxRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 18,
    },
    checkbox: {
      fontSize: 22,
      marginRight: 8,
    },
    checkboxLabel: {
      fontSize: 15,
      color: t.text,
    },
    cancelButton: {
      alignItems: "center",
      padding: 12,
    },
    cancelText: {
      color: t.danger,
      fontWeight: "600",
    },
    emptyText: {
      textAlign: "center",
      color: t.textMuted,
      marginTop: 25,
    },
    errorText: {
      color: t.danger,
      marginBottom: 12,
    },
  });
