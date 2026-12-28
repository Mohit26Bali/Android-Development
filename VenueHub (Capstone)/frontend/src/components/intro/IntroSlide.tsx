/**
 * IntroSlide.tsx: one page of the welcome tour: a picture, a headline and a sentence.
 *
 * Layer:   component
 * Uses:    art.ts (the pictures), FadeInUp, Pop, theme
 * Used by: IntroScreen
 * Why:     the picture pops in and the words rise after it each time the slide appears (`active`), so swiping feels alive.
 */
import { Image, StyleSheet, Text, View } from "react-native";

import { ART, ArtName } from "@/components/common/art";
import { FadeInUp } from "@/components/motion/FadeInUp";
import { Pop } from "@/components/motion/Pop";
import { colors, space, type } from "@/theme";

interface Props {
  width: number;
  art: ArtName;
  title: string;
  text: string;
  active: boolean;
}

export function IntroSlide({ width, art, title, text, active }: Props) {
  return (
    <View style={[styles.page, { width }]}>
      {active ? (
        <>
          <Pop>
            <Image source={ART[art]} style={styles.art} resizeMode="contain" accessibilityLabel="" />
          </Pop>
          <FadeInUp delay={200} style={styles.words}>
            <Text style={styles.title} accessibilityRole="header">{title}</Text>
            <Text style={styles.text}>{text}</Text>
          </FadeInUp>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: space[5], gap: space[5] },
  art: { width: 320, height: 240 },
  words: { gap: space[3], alignItems: "center" },
  title: { ...type.display, color: colors.text, textAlign: "center" },
  text: { ...type.body, color: colors.textMuted, textAlign: "center" },
});
