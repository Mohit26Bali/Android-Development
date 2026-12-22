import { useMemo } from "react";
import { Modal, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme, type Theme } from "../theme";
import Icon from "./Icon";

export type Sort = "featured" | "priceAsc" | "priceDesc";

type Props = {
  visible: boolean;
  onClose: () => void;
  sort: Sort;
  onSort: (sort: Sort) => void;
  priceCap: number | null;
  onPriceCap: (cap: number | null) => void;
  priceCaps: number[];
  inStockOnly: boolean;
  onInStockOnly: (value: boolean) => void;
  resultCount: number;
  onReset: () => void;
};

const SORTS: { value: Sort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "priceAsc", label: "Price: low to high" },
  { value: "priceDesc", label: "Price: high to low" },
];

// One choice in a group (only one can be picked)
function Option({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  return (
    <Pressable
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
    >
      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

// The less-used filters live here, so the catalogue itself stays short
export default function FilterSheet({
  visible,
  onClose,
  sort,
  onSort,
  priceCap,
  onPriceCap,
  priceCaps,
  inStockOnly,
  onInStockOnly,
  resultCount,
  onReset,
}: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close filters"
        />

        <View style={[styles.sheet, { paddingBottom: insets.bottom + 14 }]}>
          <View style={styles.titleRow}>
            <Text style={styles.title} accessibilityRole="header">
              Filters
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel="Close filters"
            >
              <Icon name="close" size={20} color={theme.text} />
            </Pressable>
          </View>

          <Text style={styles.sectionLabel}>Sort by</Text>
          <View style={styles.options}>
            {SORTS.map((item) => (
              <Option
                key={item.value}
                label={item.label}
                selected={sort === item.value}
                onPress={() => onSort(item.value)}
              />
            ))}
          </View>

          <Text style={styles.sectionLabel}>Price</Text>
          <View style={styles.options}>
            <Option
              label="Any price"
              selected={priceCap === null}
              onPress={() => onPriceCap(null)}
            />
            {priceCaps.map((cap) => (
              <Option
                key={cap}
                label={`Under ₹${cap.toLocaleString("en-IN")}`}
                selected={priceCap === cap}
                onPress={() => onPriceCap(cap)}
              />
            ))}
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>In stock only</Text>
            <Switch
              value={inStockOnly}
              onValueChange={onInStockOnly}
              trackColor={{ true: theme.primary, false: theme.border }}
              thumbColor="#ffffff"
              accessibilityLabel="In stock only"
            />
          </View>

          <View style={styles.buttons}>
            <Pressable
              style={styles.resetButton}
              onPress={onReset}
              accessibilityRole="button"
            >
              <Text style={styles.resetText}>Reset</Text>
            </Pressable>

            <Pressable
              style={styles.applyButton}
              onPress={onClose}
              accessibilityRole="button"
            >
              <Text style={styles.applyText}>
                Show {resultCount} {resultCount === 1 ? "item" : "items"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: t.overlay,
      justifyContent: "flex-end",
    },
    sheet: {
      backgroundColor: t.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: 18,
      paddingTop: 16,
    },
    titleRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    title: { fontSize: 20, fontWeight: "800", color: t.text },
    closeButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: t.bg,
      alignItems: "center",
      justifyContent: "center",
    },
    sectionLabel: {
      fontSize: 13,
      fontWeight: "700",
      color: t.textMuted,
      marginTop: 14,
      marginBottom: 8,
    },
    options: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    option: {
      minHeight: 44,
      paddingHorizontal: 14,
      justifyContent: "center",
      borderRadius: 22,
      borderWidth: 1,
      borderColor: t.border,
      backgroundColor: t.surface,
    },
    optionSelected: { backgroundColor: t.primary, borderColor: t.primary },
    optionText: { color: t.text, fontWeight: "600", fontSize: 14 },
    optionTextSelected: { color: "#ffffff" },
    switchRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      minHeight: 48,
      marginTop: 12,
    },
    switchLabel: { fontSize: 15, fontWeight: "600", color: t.text },
    buttons: { flexDirection: "row", gap: 10, marginTop: 12 },
    resetButton: {
      minHeight: 50,
      paddingHorizontal: 22,
      justifyContent: "center",
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: t.primaryDark,
    },
    resetText: { color: t.primaryDark, fontWeight: "bold" },
    applyButton: {
      flex: 1,
      minHeight: 50,
      justifyContent: "center",
      alignItems: "center",
      borderRadius: 12,
      backgroundColor: t.primary,
    },
    applyText: { color: "#ffffff", fontWeight: "bold" },
  });
