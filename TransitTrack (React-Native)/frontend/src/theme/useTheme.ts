import { StyleSheet, useColorScheme, type TextStyle, type ViewStyle } from "react-native";

import { dark, light, type Colors } from "./tokens";

export function useColors(): Colors {
  return useColorScheme() === "dark" ? dark : light;
}

/** Styles that depend on the theme. Each version (light and dark) is built only once. */
export function createStyles<const T extends Record<string, ViewStyle | TextStyle>>(build: (c: Colors) => T): () => T {
  const cache = new Map<Colors, T>();
  return function useStyles() {
    const colors = useColors();
    let styles = cache.get(colors);
    if (!styles) {
      styles = StyleSheet.create(build(colors));
      cache.set(colors, styles);
    }
    return styles;
  };
}
