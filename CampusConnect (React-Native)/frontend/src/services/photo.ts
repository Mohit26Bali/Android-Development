import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { ApiError } from "./ApiError";

const LONGEST = 1600;

export interface Photo {
  uri: string;
  jpeg: Uint8Array;
}

/** From the camera or the phone's pictures. Null if the person changed their mind. Made smaller before it is sent. */
export async function takePhoto(from: "camera" | "library"): Promise<Photo | null> {
  if (from === "camera") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new ApiError(403, permission.canAskAgain ? "The camera was not allowed. You can also choose a picture." : "The camera is switched off for this app. Allow it in your phone's settings, under Apps.");
    }
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1 };
  const picked = from === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  const asset = picked.assets?.[0];
  if (picked.canceled || !asset) return null;

  const context = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > LONGEST) {
    context.resize(asset.width >= asset.height ? { width: LONGEST } : { height: LONGEST });
  }
  const image = await context.renderAsync();
  const { uri, base64 } = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
  if (!base64) throw new ApiError(400, "This picture could not be read. Try another one.");
  const text = atob(base64.replace(/^data:[^,]*,/, ""));
  return { uri, jpeg: Uint8Array.from(text, (c) => c.charCodeAt(0)) };
}
