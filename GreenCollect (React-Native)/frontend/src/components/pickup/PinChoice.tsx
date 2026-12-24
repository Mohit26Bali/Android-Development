import { useMutation } from "@tanstack/react-query";
import { View } from "react-native";

import type { Place } from "../../models/live";
import { messageOf } from "../../services/ApiError";
import { whereAmI } from "../../services/positions";
import { space } from "../../theme/tokens";
import { haptic } from "../../utils/haptics";
import { Button } from "../common/Button";
import { FieldError } from "../common/Field";
import { Icon } from "../common/Icon";
import { Txt } from "../common/Txt";

/** Puts the pickup on the collector's map. Optional: the written address is enough to be collected. */
export function PinChoice({ place, society, onChange }: { place: Place | null; society: string | null; onChange: (place: Place | null) => void }) {
  const find = useMutation({ mutationFn: whereAmI, onSuccess: (p) => { haptic.success(); onChange(p); }, onError: haptic.problem });
  if (place || society) {
    return (
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.m }}>
        <Icon name="map-marker-check-outline" />
        <Txt style={{ flex: 1 }}>{place ? "Your location is on the collector's map." : `${society} is on the collector's map.`}</Txt>
        {place ? <Button kind="secondary" label="Remove" onPress={() => onChange(null)} /> : null}
      </View>
    );
  }
  return (
    <View style={{ gap: space.s }}>
      <Button kind="secondary" icon="crosshairs-gps" label="Add my location" busy={find.isPending} onPress={() => find.mutate()} />
      {find.error ? <FieldError>{messageOf(find.error)}</FieldError> : <Txt variant="small" tone="muted">Optional. Only if you are at this address now. On the day you can see how far away the collector is.</Txt>}
    </View>
  );
}
