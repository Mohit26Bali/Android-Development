/**
 * SlotGrid.tsx: the free slots of the chosen day, three to a row.
 *
 * Layer:   component
 * Uses:    SlotChip, models/booking (Slot), utils/time (the start time as text), theme
 * Used by: BookingSection
 * Why:     it only lays the chips out and reports which slot was tapped. What a tap means is the screen's decision.
 */
import { StyleSheet, View } from "react-native";

import { Slot } from "@/models/booking";
import { space } from "@/theme";
import { formatTime } from "@/utils/time";
import { SlotChip } from "./SlotChip";

interface SlotGridProps {
  slots: Slot[];
  selectedId: number | null;
  onSelect: (slot: Slot) => void;
}

export function SlotGrid({ slots, selectedId, onSelect }: SlotGridProps) {
  return (
    <View style={styles.grid}>
      {slots.map((slot) => (
        <SlotChip key={slot.id} time={formatTime(slot.startAt)} selected={slot.id === selectedId} onPress={() => onSelect(slot)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
});
