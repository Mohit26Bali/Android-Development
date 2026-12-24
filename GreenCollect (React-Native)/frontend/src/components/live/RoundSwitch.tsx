import { useMutation } from "@tanstack/react-query";
import { View } from "react-native";

import { messageOf } from "../../services/ApiError";
import { startRound, stopRound } from "../../services/roundSharer";
import { useRound } from "../../state/roundStore";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { haptic } from "../../utils/haptics";
import { Button } from "../common/Button";
import { FieldError } from "../common/Field";
import { Icon } from "../common/Icon";
import { Txt } from "../common/Txt";

/** Says who can see the collector before it starts, and stays in sight while it is on. */
export function RoundSwitch() {
  const s = useStyles();
  const { key, me, offline } = useRound();
  const start = useMutation({ mutationFn: startRound, onSuccess: haptic.success, onError: haptic.problem });
  if (!key || start.isPending) {
    return (
      <View style={{ gap: space.s }}>
        <Button icon="truck-fast-outline" label="Start round" busy={start.isPending} onPress={() => start.mutate()} />
        {start.error ? <FieldError>{messageOf(start.error)}</FieldError> : <Txt variant="small" tone="muted">People waiting for you today can then see where you are, until you end the round.</Txt>}
      </View>
    );
  }
  const text = offline ? "No connection. They see where you last were." : me ? "Keep the app open, or they only see where you last were." : "Looking for your position.";
  return (
    <View style={s.on}>
      <Icon name={offline ? "access-point-off" : "access-point"} tone={offline ? "ageing" : "onPlate"} />
      <View style={s.text} accessibilityLiveRegion="polite">
        <Txt variant="strong" tone="onPlate">People waiting can see you</Txt>
        <Txt variant="small" tone="onPlateMuted">{text}</Txt>
      </View>
      <Button kind="secondary" label="End" onPress={stopRound} />
    </View>
  );
}

const useStyles = createStyles((c) => ({
  on: { flexDirection: "row", alignItems: "center", gap: space.m, padding: space.m, paddingLeft: space.l, borderRadius: radius.card, backgroundColor: c.plate },
  text: { flex: 1 },
}));
