import { useEffect, useState, useMemo } from "react";

import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { router } from "expo-router";

import { SessionExpiredError } from "../services/api";
import {
  createProduct,
  getProduct,
  updateProduct,
} from "../services/productService";
import { endSession } from "../services/session";

import type { ProductInput } from "../types/product";
import { Text, TextInput } from "./themed";
import { useTheme, type Theme } from "../theme";

type Errors = Partial<
  Record<
    "name" | "price" | "category" | "stock" | "image" | "description",
    string
  >
>;

type AdminProductFormProps =
  { mode: "create" } | { mode: "edit"; productId: number };

// Shared fields and validation for the separate admin create/edit routes.
export default function AdminProductForm(props: AdminProductFormProps) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  const editing = props.mode === "edit";

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("0");
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [featuresText, setFeaturesText] = useState(""); // one feature per line

  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  // When editing, fill the form with the product's current values
  useEffect(() => {
    if (props.mode !== "edit") return;
    const productId = props.productId;

    async function load() {
      try {
        setLoading(true);
        setLoadError(null);

        const product = await getProduct(productId);

        setName(product.name);
        setPrice(String(product.price));
        setCategory(product.category);
        setStock(String(product.stockQuantity));
        setImageUrl(product.imageUrl ?? "");
        setDescription(product.description);
        setFeaturesText(product.features.join("\n"));
      } catch (err) {
        if (err instanceof SessionExpiredError) {
          await endSession();
          return;
        }

        setLoadError(
          err instanceof Error ? err.message : "Unable to load the product.",
        );
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [props.mode, props.mode === "edit" ? props.productId : undefined]);

  // Checks the form on the phone. The backend checks everything again.
  function validate(): ProductInput | null {
    const found: Errors = {};

    if (name.trim() === "") found.name = "Enter a name";
    if (category.trim() === "") found.category = "Enter a category";
    if (description.trim() === "") found.description = "Enter a description";

    const priceNumber = Number(price);
    if (
      price.trim() === "" ||
      !Number.isFinite(priceNumber) ||
      priceNumber <= 0
    ) {
      found.price = "Enter a price above 0";
    }

    const stockNumber = Number(stock);
    if (
      stock.trim() === "" ||
      !Number.isInteger(stockNumber) ||
      stockNumber < 0
    ) {
      found.stock = "Stock must be a whole number, 0 or more";
    }

    const url = imageUrl.trim();
    if (url !== "" && !/^https?:\/\/\S+$/.test(url)) {
      found.image = "Use a web address starting with http:// or https://";
    }

    setErrors(found);

    if (Object.keys(found).length > 0) return null;

    return {
      name: name.trim(),
      price: priceNumber,
      category: category.trim(),
      description: description.trim(),
      features: featuresText
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line !== ""),
      stockQuantity: stockNumber,
      imageUrl: url,
    };
  }

  async function save() {
    if (saving) return;

    const input = validate();
    if (!input) return;

    try {
      setSaving(true);

      if (props.mode === "edit") {
        await updateProduct(props.productId, input);
      } else {
        await createProduct(input);
      }

      // The products screen refreshes itself when it comes back into view
      router.back();
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await endSession();
        return;
      }

      Alert.alert(
        "Could not save",
        err instanceof Error ? err.message : "Unable to save the product.",
      );
    } finally {
      setSaving(false);
    }
  }

  const showPreview = /^https?:\/\/\S+$/.test(imageUrl.trim()) && !imageFailed;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back"
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <Text style={styles.heading}>
          {editing ? "Edit Product" : "Add Product"}
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#00796b" />
        </View>
      ) : loadError ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{loadError}</Text>
          <Pressable style={styles.primaryButton} onPress={() => router.back()}>
            <Text style={styles.buttonText}>Go back</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
        >
          <Field label="Name" error={errors.name}>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Wireless Mouse"
            />
          </Field>

          <View style={styles.twoColumns}>
            <View style={styles.column}>
              <Field label="Price (₹)" error={errors.price}>
                <TextInput
                  style={styles.input}
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="decimal-pad"
                  placeholder="799"
                />
              </Field>
            </View>

            <View style={styles.column}>
              <Field label="Stock" error={errors.stock}>
                <TextInput
                  style={styles.input}
                  value={stock}
                  onChangeText={setStock}
                  keyboardType="number-pad"
                  placeholder="20"
                />
              </Field>
            </View>
          </View>

          <Field label="Category" error={errors.category}>
            <TextInput
              style={styles.input}
              value={category}
              onChangeText={setCategory}
              placeholder="e.g. Accessories"
            />
          </Field>

          <Field label="Picture web address (optional)" error={errors.image}>
            <TextInput
              style={styles.input}
              value={imageUrl}
              onChangeText={(text) => {
                setImageUrl(text);
                setImageFailed(false);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              placeholder="https://images.pexels.com/..."
            />
          </Field>

          {showPreview && (
            <Image
              style={styles.preview}
              source={{ uri: imageUrl.trim() }}
              onError={() => setImageFailed(true)}
            />
          )}
          {imageFailed && (
            <Text style={styles.errorText}>
              That picture could not be loaded.
            </Text>
          )}

          <Field label="Description" error={errors.description}>
            <TextInput
              style={[styles.input, styles.multiline]}
              value={description}
              onChangeText={setDescription}
              multiline
              placeholder="What is it, in a sentence or two?"
            />
          </Field>

          <Field label="Features (one per line, optional)">
            <TextInput
              style={[styles.input, styles.multiline]}
              value={featuresText}
              onChangeText={setFeaturesText}
              multiline
              placeholder={"Bluetooth 5.3\n30 hour battery"}
            />
          </Field>

          <Pressable
            style={[styles.saveButton, saving && styles.disabled]}
            disabled={saving}
            onPress={save}
          >
            <Text style={styles.saveText}>
              {saving ? "Saving..." : editing ? "Save changes" : "Add product"}
            </Text>
          </Pressable>
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

// A label above an input, with a red message under it when something is wrong
function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: t.bg,
    },
    center: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 12,
      paddingTop: 48,
      paddingBottom: 14,
      backgroundColor: t.surface,
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: t.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    backText: {
      fontSize: 28,
      lineHeight: 32,
      color: t.primaryDark,
    },
    heading: {
      fontSize: 22,
      fontWeight: "bold",
      color: t.primaryDark,
    },
    body: {
      padding: 16,
      paddingBottom: 40,
    },
    field: {
      marginBottom: 14,
    },
    label: {
      color: t.textMuted,
      marginBottom: 6,
      fontWeight: "600",
    },
    input: {
      backgroundColor: t.surface,
      borderWidth: 1,
      borderColor: t.border,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 16,
    },
    multiline: {
      minHeight: 90,
      textAlignVertical: "top",
    },
    twoColumns: {
      flexDirection: "row",
      gap: 12,
    },
    column: {
      flex: 1,
    },
    preview: {
      width: "100%",
      height: 170,
      borderRadius: 10,
      marginBottom: 14,
      resizeMode: "cover",
      backgroundColor: t.border,
    },
    fieldError: {
      color: t.danger,
      marginTop: 4,
      fontSize: 13,
    },
    errorText: {
      color: t.danger,
      textAlign: "center",
      marginBottom: 12,
    },
    saveButton: {
      backgroundColor: t.primary,
      paddingVertical: 15,
      borderRadius: 12,
      alignItems: "center",
      marginTop: 8,
    },
    saveText: {
      color: "#ffffff",
      fontSize: 17,
      fontWeight: "bold",
    },
    disabled: {
      opacity: 0.5,
    },
    primaryButton: {
      backgroundColor: t.primary,
      padding: 13,
      borderRadius: 8,
    },
    buttonText: {
      color: "#ffffff",
      fontWeight: "bold",
    },
  });
