/**
 * FacilityPicker.tsx: "Facility: Badminton Court 1" as one field that opens a searchable list in a sheet.
 *
 * Layer:   component (it keeps only whether the sheet is open and what is typed in its search box)
 * Uses:    BottomSheet, TextField, Icon, Chip, theme, utils/facilities
 * Used by: BlockSlotsScreen
 * Why:     a sideways row of chips is fine for three facilities and hopeless for thirty. A field that says what is chosen,
 *          and a sheet with a search box and the whole list, scales to any number and matches how the date and time are chosen.
 */
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { Chip } from "@/components/common/Chip";
import { BottomSheet } from "@/components/common/BottomSheet";
import { Icon } from "@/components/common/Icon";
import { TextField } from "@/components/common/TextField";
import { FacilityType } from "@/models/facility";
import { colors, pressedBackground, radius, ripple, space, TOUCH_MIN, type } from "@/theme";
import { facilityTypeLabel } from "@/utils/facilities";

interface Option {
  id: number;
  name: string;
  type: FacilityType;
  location: string;
}

interface Props {
  facilities: Option[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export function FacilityPicker({ facilities, selectedId, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const chosen = facilities.find((f) => f.id === selectedId) ?? null;
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = facilities.filter((f) => words.every((w) => `${f.name} ${f.location} ${f.type}`.toLowerCase().includes(w)));

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>Facility</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Facility: ${chosen?.name ?? "none chosen"}. Opens the list`}
        onPress={() => setOpen(true)}
        android_ripple={ripple}
        style={({ pressed }) => [styles.field, pressed && styles.pressed]}
      >
        <Icon name="map-pin" size={22} color={colors.primary} />
        <Text style={styles.value} numberOfLines={1}>{chosen ? chosen.name : "Choose a facility"}</Text>
        <Icon name="chevron-right" size={20} color={colors.textMuted} />
      </Pressable>

      <BottomSheet visible={open} onClose={() => setOpen(false)}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Choose a facility</Text>
          <TextField label="Search" value={search} onChangeText={setSearch} autoCapitalize="none" />
          <FlatList
            style={styles.list}
            data={shown}
            keyExtractor={(f) => String(f.id)}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={styles.none}>Nothing matches.</Text>}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: item.id === selectedId }}
                onPress={() => {
                  onSelect(item.id);
                  setOpen(false);
                }}
                android_ripple={ripple}
                style={({ pressed }) => [styles.option, item.id === selectedId && styles.selected, pressed && styles.pressed]}
              >
                <View style={styles.text}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>{item.location}</Text>
                </View>
                <Chip label={facilityTypeLabel(item.type)} />
              </Pressable>
            )}
          />
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[2] },
  label: { ...type.label, color: colors.text },
  field: { flexDirection: "row", alignItems: "center", gap: space[3], minHeight: TOUCH_MIN, paddingHorizontal: space[3], borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderControl, backgroundColor: colors.surface },
  pressed: { backgroundColor: pressedBackground },
  value: { ...type.body, color: colors.text, flex: 1 },
  sheet: { padding: space[4], paddingBottom: space[5], gap: space[3], maxHeight: 560 },
  title: { ...type.heading, color: colors.text },
  list: { flexGrow: 0 },
  option: { flexDirection: "row", alignItems: "center", gap: space[3], minHeight: TOUCH_MIN, paddingVertical: space[2], paddingHorizontal: space[2], borderRadius: radius.md },
  selected: { backgroundColor: colors.primaryTint },
  text: { flex: 1 },
  name: { ...type.body, color: colors.text },
  meta: { ...type.bodySmall, color: colors.textMuted },
  none: { ...type.body, color: colors.textMuted, padding: space[3] },
});
