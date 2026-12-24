// "Photo of the food" on the Create donation form: take one, or choose one. Optional, but organisations
// trust a real photo more. Shows the chosen photo with a way to change or remove it.
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { usePhotoPicker } from "../../hooks/usePhotoPicker";
import { radius, spacing, theme, typography } from "../../theme";
import { photoUri } from "../../utils/photos";
import { Button } from "../common/Button";
import { InlineMessage } from "../feedback/InlineMessage";

type PickerState = ReturnType<typeof usePhotoPicker>;

// existingPhotoUrl: editing a donation that already has a photo. It is shown until a new one is chosen.
export function PhotoPicker({ picker, disabled, existingPhotoUrl = null }: { picker: PickerState; disabled?: boolean; existingPhotoUrl?: string | null }) {
  const { photo, message, fromCamera, fromLibrary, remove } = picker;
  const shown = photo?.uri ?? photoUri(existingPhotoUrl);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Photo of the food (optional)</Text>
      <Text style={styles.hint}>A real photo helps organisations see what to expect. It shows exactly what you add here.</Text>

      {shown ? (
        <View style={styles.chosen}>
          <Image source={{ uri: shown }} style={styles.image} contentFit="cover" accessibilityLabel={photo ? "The photo you chose" : "The current photo"} />
          <View style={styles.row}>
            <Button style={styles.flex} title="Change" variant="secondary" onPress={fromLibrary} disabled={disabled} />
            {photo ? <Button style={styles.flex} title={existingPhotoUrl ? "Keep old photo" : "Remove"} variant="ghost" onPress={remove} disabled={disabled} /> : null}
          </View>
        </View>
      ) : (
        <View style={styles.row}>
          <Button style={styles.flex} title="Take photo" variant="secondary" onPress={fromCamera} disabled={disabled} />
          <Button style={styles.flex} title="Choose photo" variant="secondary" onPress={fromLibrary} disabled={disabled} />
        </View>
      )}

      {message ? <InlineMessage kind="error" message={message} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  label: { fontSize: typography.fontSize.md, fontWeight: typography.fontWeight.semibold, color: theme.colors.textPrimary },
  hint: { fontSize: typography.fontSize.sm, color: theme.colors.textSecondary, marginBottom: spacing.xs },
  chosen: { gap: spacing.sm },
  image: { width: "100%", aspectRatio: 4 / 3, borderRadius: radius.lg, backgroundColor: theme.colors.primarySoft },
  row: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
});
