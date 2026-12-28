/**
 * FacilityFilters.tsx: the search box with a sort button, and the type chips, above the facility list.
 *
 * Layer:   component (it keeps only "is the sort sheet open"; what is typed and chosen belongs to the screen)
 * Uses:    TextField, ChoiceChips, BottomSheet, Icon, theme, utils/facilities (the option types)
 * Used by: FacilitiesScreen
 * Why:     with 18 places, scrolling is not a way to find one. Search covers name, area and description; the four type
 *          chips fit on one line; sorting is a button beside the search box that opens a sheet of options (a row of sort
 *          chips needed sideways scrolling). All of it happens on the phone, on the list already loaded.
 */
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BottomSheet } from "@/components/common/BottomSheet";
import { ChoiceChips } from "@/components/common/ChoiceChips";
import { Icon } from "@/components/common/Icon";
import { TextField } from "@/components/common/TextField";
import { colors, pressedBackground, radius, ripple, space, TOUCH_MIN, type } from "@/theme";
import { SortKey, TypeFilter } from "@/utils/facilities";

const TYPES: { key: TypeFilter; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "COURT", label: "Courts" },
  { key: "HALL", label: "Halls" },
  { key: "ROOM", label: "Rooms" },
];
const SORTS: { key: SortKey; label: string }[] = [
  { key: "recommended", label: "Recommended for you" },
  { key: "priceLow", label: "Price: low to high" },
  { key: "priceHigh", label: "Price: high to low" },
  { key: "name", label: "Name, A to Z" },
];

interface Props {
  search: string;
  type: TypeFilter;
  sort: SortKey;
  onSearch: (text: string) => void;
  onType: (type: TypeFilter) => void;
  onSort: (sort: SortKey) => void;
  /** The administrator's list has no "for you" order: its default is the order the server sends. */
  adminOrder?: boolean;
}

export function FacilityFilters({ search, type: typeFilter, sort, onSearch, onType, onSort, adminOrder = false }: Props) {
  const sorts = adminOrder ? SORTS.map((s) => (s.key === "recommended" ? { ...s, label: "Newest first" } : s)) : SORTS;
  const [open, setOpen] = useState(false);
  const changed = sort !== "recommended";

  return (
    <View style={styles.box}>
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <TextField label="Search" value={search} onChangeText={onSearch} autoCapitalize="none" returnKeyType="search" />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Sort, now ${sorts.find((s) => s.key === sort)?.label}`}
          onPress={() => setOpen(true)}
          android_ripple={ripple}
          style={({ pressed }) => [styles.sortButton, changed && styles.sortActive, pressed && styles.pressed]}
        >
          <Icon name="arrow-up-down" size={22} color={changed ? colors.onPrimary : colors.primary} />
        </Pressable>
      </View>
      <ChoiceChips options={TYPES} selected={typeFilter} onSelect={onType} />

      <BottomSheet visible={open} onClose={() => setOpen(false)}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Sort by</Text>
          {sorts.map((option) => {
            const active = option.key === sort;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  onSort(option.key);
                  setOpen(false);
                }}
                android_ripple={ripple}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              >
                <Text style={[styles.optionText, active && styles.optionActive]}>{option.label}</Text>
                {active ? <Icon name="check" size={22} color={colors.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space[3] },
  searchRow: { flexDirection: "row", alignItems: "flex-end", gap: space[2] },
  search: { flex: 1 },
  sortButton: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: "center", justifyContent: "center", borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderControl, backgroundColor: colors.surface },
  sortActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pressed: { backgroundColor: pressedBackground },
  sheet: { paddingHorizontal: space[4], paddingBottom: space[5], gap: space[1] },
  sheetTitle: { ...type.heading, color: colors.text, marginBottom: space[2] },
  option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: TOUCH_MIN, paddingHorizontal: space[2], borderRadius: radius.md },
  optionText: { ...type.body, color: colors.text },
  optionActive: { ...type.label, color: colors.primary },
});
