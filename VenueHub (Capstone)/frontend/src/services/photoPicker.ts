/**
 * photoPicker.ts: opens the phone's photo library or camera and returns the chosen picture.
 *
 * Layer:   service (it talks to the phone, like the network services talk to the server)
 * Uses:    expo-image-picker, utils/photoUpload (the PickedPhoto shape)
 * Used by: useFacilityPhoto
 * Why:     works in Expo Go and in a built app. Returns the picture, or null if the person backed out, or a message to
 *          show when it could not open (for example the camera is switched off for the app). The picture is cropped to 3:2,
 *          the shape of the photo area on the facility cards, and compressed (quality 0.7) so a phone photo stays well
 *          under the server's 5 MB limit.
 */
import * as ImagePicker from "expo-image-picker";

import { PickedPhoto } from "../utils/photoUpload";

export type PickResult = { photo: PickedPhoto } | { message: string } | null;

const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], allowsEditing: true, aspect: [3, 2], quality: 0.7, base64: true };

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
      return { message: "The camera is switched off for VenueHub. Allow it in your phone's settings, or choose a photo instead." };
    }
    return toResult(await ImagePicker.launchCameraAsync(OPTIONS));
  } catch {
    return { message: "Could not open the camera. Please try again or choose a photo." };
  }
}
