import { useState } from "react";
import { Image, View } from "react-native";

import { usePhotoSource } from "../../hooks/usePhotoSource";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Txt } from "../common/Txt";

/** The finder's photo, to compare with what a claimant says. */
export function DeskPhoto({ id }: { id: number }) {
  const s = useStyles();
  const photo = usePhotoSource(id);
  const [failed, setFailed] = useState(false);
  if (failed || photo.failed) return <Txt tone="alert">The photo could not be loaded.</Txt>;
  return (
    <View style={{ gap: space.xs }}>
      {photo.source ? <Image source={photo.source} style={s.photo} resizeMode="contain" accessibilityLabel="Photo from the finder" onError={() => setFailed(true)} /> : <View style={s.photo} />}
      <Txt variant="small" tone="muted">Only the desk sees this. Do not show it before somebody has answered.</Txt>
    </View>
  );
}

const useStyles = createStyles((c) => ({
  photo: { width: "100%", height: 260, borderRadius: radius.card, backgroundColor: c.border },
}));
