/**
 * GalleryEditor.tsx: the extra pictures of a facility on its edit form: small thumbnails with a delete cross, and add buttons.
 *
 * Layer:   component
 * Uses:    expo-image, Icon, Button, StatusBanner, theme
 * Used by: FacilityEditScreen
 * Why:     the main photo is handled by PhotoSection; this is for up to 8 more. Each is saved the moment it is chosen and removed
 *          with one tap on its cross (deleting a picture is easy to redo, so it does not ask first).
 */
import { Image } from "expo-image";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/common/Button";
import { Icon } from "@/components/common/Icon";
import { StatusBanner } from "@/components/common/StatusBanner";
import { GalleryPhoto } from "@/models/facility";
import { colors, radius, space, type } from "@/theme";

interface Props {
  extras: GalleryPhoto[];
  busyId: number | "adding" | null;
  error: string | null;
  onChoose: () => void;
  onTake: () => void;
  onRemove: (photoId: number) => void;
}

export function GalleryEditor({ extras, busyId, error, onChoose, onTake, onRemove }: Props) {
  return (
    <View style={styles.section}>
      <Text style={styles.label}>Gallery ({extras.length} of 8 extra photos)</Text>
      <Text style={styles.hint}>Members swipe through the main photo and these. Each is saved as soon as you choose it.</Text>
      {extras.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {extras.map((p) => (
            <View key={p.uri} style={styles.thumbBox}>
              <Image source={{ uri: p.uri }} style={styles.thumb} contentFit="cover" accessibilityLabel="Gallery photo" />
              <Pressable accessibilityRole="button" accessibilityLabel="Delete this photo" disabled={busyId !== null} onPress={() => p.id !== null && onRemove(p.id)} style={styles.cross} hitSlop={8}>
                <Icon name="x" size={16} color={colors.onSecondary} />
              </Pressable>
            </View>
          ))}
        </ScrollView>
      ) : null}
      {error ? <StatusBanner tone="danger" message={error} /> : null}
      <Button label="Add a gallery photo" variant="secondary" onPress={onChoose} loading={busyId === "adding"} disabled={extras.length >= 8} />
      <Button label="Take a gallery photo" variant="secondary" onPress={onTake} disabled={busyId !== null || extras.length >= 8} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[2] },
  label: { ...type.label, color: colors.text },
  hint: { ...type.bodySmall, color: colors.textMuted },
  row: { gap: space[2] },
  thumbBox: { width: 120, height: 80 },
  thumb: { width: 120, height: 80, borderRadius: radius.md, backgroundColor: colors.surfaceSunken },
  cross: { position: "absolute", top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: "rgba(20, 43, 59, 0.8)", alignItems: "center", justifyContent: "center" },
});
