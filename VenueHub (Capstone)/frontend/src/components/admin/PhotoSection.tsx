/**
 * PhotoSection.tsx: the facility's photo on the edit form, with the buttons to change it.
 *
 * Layer:   component
 * Uses:    FacilityImage, Button, StatusBanner, theme
 * Used by: FacilityEditScreen
 * Why:     members see this picture on the facility card and page, so the administrator sees exactly that here. Without a
 *          photo the app draws a plan illustration for the kind of facility, and so does this. A photo is saved the moment
 *          it is chosen (the sentence under it says so). A facility that is not saved yet has nowhere to keep a photo, so
 *          for it the section asks to save first instead of showing buttons that cannot work.
 */
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/common/Button";
import { StatusBanner } from "@/components/common/StatusBanner";
import { FacilityImage } from "@/components/facility/FacilityImage";
import { FacilityType } from "@/models/facility";
import { colors, radius, space, type } from "@/theme";

interface PhotoSectionProps {
  name: string;
  type: FacilityType;
  photoUri: string | null;
  /** False for a facility that has not been saved yet. */
  canUpload: boolean;
  uploading: boolean;
  saved: boolean;
  error: string | null;
  onChoose: () => void;
  onTake: () => void;
}

export function PhotoSection(props: PhotoSectionProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.label}>Photo</Text>
      <View style={styles.picture}>
        <FacilityImage name={props.name || "New facility"} type={props.type} photoUri={props.photoUri} />
      </View>
      {props.canUpload ? (
        <>
          <Text style={styles.hint}>{props.photoUri ? "This is what members see. A new photo replaces it and is saved at once." : "No photo yet, so members see a drawing. A photo is saved as soon as you choose it."}</Text>
          {props.saved ? <StatusBanner tone="success" message="Photo saved." /> : null}
          {props.error ? <StatusBanner tone="danger" message={props.error} /> : null}
          <Button label={props.photoUri ? "Choose a different photo" : "Choose a photo"} variant="secondary" onPress={props.onChoose} loading={props.uploading} />
          <Button label="Take a photo" variant="secondary" onPress={props.onTake} disabled={props.uploading} />
        </>
      ) : (
        <Text style={styles.hint}>Save the facility first, then you can add a photo.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[2] },
  label: { ...type.label, color: colors.text },
  picture: { borderRadius: radius.lg, overflow: "hidden" },
  hint: { ...type.bodySmall, color: colors.textMuted },
});
