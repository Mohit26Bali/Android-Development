import { useMutation } from "@tanstack/react-query";
import { Platform, View } from "react-native";

import { messageOf } from "../../services/ApiError";
import { takePhoto, type Photo } from "../../services/photo";
import { space } from "../../theme/tokens";
import { Button } from "../common/Button";
import { FieldError } from "../common/Field";

/** Camera or an existing picture. busy: the picture is on its way to the server. */
export function PhotoButtons({ onPhoto, busy = false }: { onPhoto: (photo: Photo) => void; busy?: boolean }) {
  const pick = useMutation({ mutationFn: takePhoto, onSuccess: (photo) => photo && onPhoto(photo) });
  const working = busy || pick.isPending;
  return (
    <View style={{ gap: space.s }}>
      <View style={{ flexDirection: "row", gap: space.s }}>
        {Platform.OS === "web" ? null : <Button grow kind="secondary" icon="camera-outline" label="Take a photo" busy={working} onPress={() => pick.mutate("camera")} />}
        <Button grow kind="secondary" icon="image-outline" label="Choose one" busy={working} onPress={() => pick.mutate("library")} />
      </View>
      {pick.error ? <FieldError>{messageOf(pick.error)}</FieldError> : null}
    </View>
  );
}
