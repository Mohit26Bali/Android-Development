// Opens the phone's camera or photo library (expo-image-picker). Works in Expo Go and in a built app.
// Returns the chosen picture, or null if the person backed out, or a message to show when it could not open.
import * as ImagePicker from "expo-image-picker";

import { PickedPhoto } from "../utils/photoUpload";

export type PickResult = { photo: PickedPhoto } | { message: string } | null;

// A 4:3 crop, like the photo area on the cards. Quality 0.7 keeps a phone photo well under the 5 MB limit.
const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], allowsEditing: true, aspect: [4, 3], quality: 0.7, base64: true };

function toResult(result: ImagePicker.ImagePickerResult): PickResult {
  if (result.canceled || result.assets.length === 0) return null;
  const asset = result.assets[0];
  return { photo: { uri: asset.uri, mimeType: asset.mimeType ?? null, base64: asset.base64 ?? null } };
}

export async function chooseFromLibrary(): Promise<PickResult> {
  try {
    return toResult(await ImagePicker.launchImageLibraryAsync(OPTIONS));
  } catch {
    return { message: "Could not open your photos. Please try again." };
  }
}

export async function takePhoto(): Promise<PickResult> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { message: "The camera is switched off for FoodRescue. Allow it in your phone's settings, or choose a photo instead." };
    }
    return toResult(await ImagePicker.launchCameraAsync(OPTIONS));
  } catch {
    return { message: "Could not open the camera. Please try again or choose a photo." };
  }
}
