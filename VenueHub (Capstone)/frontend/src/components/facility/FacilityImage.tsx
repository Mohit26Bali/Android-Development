/**
 * FacilityImage.tsx: a facility's picture at 3:2, a photo if it has one, otherwise the plan illustration for its type.
 *
 * Layer:   component
 * Uses:    components/common/Illustration, utils/facilities (which drawing suits the type), theme
 * Used by: FacilityCard and FacilityDetailScreen
 * Why:     not every facility has a photo, and a photo can fail to load (no network, file removed). In both cases
 *          the drawing is shown instead, so a card is never blank or broken. The photo needs no login token: the
 *          backend serves it publicly for exactly this reason.
 */
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { Illustration } from "@/components/common/Illustration";
import { FacilityType } from "@/models/facility";
import { colors } from "@/theme";
import { illustrationFor } from "@/utils/facilities";

interface FacilityImageProps {
  name: string;
  type: FacilityType;
  photoUri: string | null;
}

export function FacilityImage({ name, type, photoUri }: FacilityImageProps) {
  const [failed, setFailed] = useState(false);
  const showPhoto = photoUri !== null && !failed;

  return (
    <View style={styles.frame}>
      {showPhoto ? (
        <Image source={{ uri: photoUri }} style={styles.fill} resizeMode="cover" accessibilityLabel={`Photo of ${name}`} onError={() => setFailed(true)} />
      ) : (
        <Illustration name={illustrationFor(type)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 3 / 2, width: "100%", overflow: "hidden", backgroundColor: colors.surfaceSunken },
  fill: { width: "100%", height: "100%" },
});
