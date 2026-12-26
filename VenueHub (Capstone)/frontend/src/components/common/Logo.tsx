/**
 * Logo.tsx: the VenueHub mark.
 *
 * Layer:   component
 * Used by: LoginScreen, and later the sign-up and welcome screens
 * Why:     five booked tiles form a V, and the lowest one is marigold: "your slot, held". The design system
 *          says not to recolour, rotate or retype it, so it is shown as the supplied picture.
 */
import { Image, StyleSheet } from "react-native";

export function Logo({ size = 72 }: { size?: number }) {
  return (
    <Image
      source={require("../../../assets/images/logo-mark.png")}
      style={[styles.image, { width: size, height: size }]}
      accessibilityLabel="VenueHub"
    />
  );
}

const styles = StyleSheet.create({
  image: { resizeMode: "contain" },
});
