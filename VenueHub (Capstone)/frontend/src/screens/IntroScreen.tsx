/**
 * IntroScreen.tsx: the welcome tour: three swipeable slides, dots, Skip and Next / Get started.
 *
 * Layer:   screen
 * Uses:    store (finishIntro), components (IntroSlide, Button, TextLink, ScreenFrame, Logo), react-native's FlatList
 * Used by: app/(intro)/index.tsx
 * Why:     the first minute decides whether someone understands the app. It says what VenueHub does in three sentences with
 *          the brand pictures, can be skipped at any point, and is shown once. Finishing or skipping opens sign-in.
 */
import { useRef, useState } from "react";
import { FlatList, StyleSheet, useWindowDimensions, View } from "react-native";

import { IntroSlide } from "@/components/intro/IntroSlide";
import { Button } from "@/components/common/Button";
import { Logo } from "@/components/common/Logo";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { TextLink } from "@/components/common/TextLink";
import { ArtName } from "@/components/common/art";
import { useAuth } from "@/store";
import { colors, radius, space } from "@/theme";

const SLIDES: { art: ArtName; title: string; text: string }[] = [
  { art: "onboard-place", title: "Pick a place", text: "Courts, halls and meeting rooms, with photos, prices and how many people fit." },
  { art: "onboard-time", title: "Choose your time", text: "See the free times on a calendar and book one hour or several, back to back." },
  { art: "onboard-held", title: "Your slot, held", text: "Pay in a few taps and it is yours. Plans change? Cancel before the cutoff for a full refund." },
];

export function IntroScreen() {
  const { finishIntro } = useAuth();
  const { width } = useWindowDimensions();
  const list = useRef<FlatList>(null);
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;

  function next() {
    if (last) finishIntro();
    else list.current?.scrollToIndex({ index: index + 1, animated: true });
  }

  return (
    <ScreenFrame edges={["top", "bottom"]}>
      <View style={styles.top}>
        <Logo />
        {last ? null : <TextLink label="Skip" onPress={finishIntro} />}
      </View>
      <FlatList
        ref={list}
        data={SLIDES}
        keyExtractor={(s) => s.title}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item, index: i }) => <IntroSlide width={width} art={item.art} title={item.title} text={item.text} active={i === index} />}
      />
      <View style={styles.bottom}>
        <View style={styles.dots} accessibilityLabel={`Slide ${index + 1} of ${SLIDES.length}`}>
          {SLIDES.map((s, i) => (
            <View key={s.title} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
        <Button label={last ? "Get started" : "Next"} onPress={next} />
      </View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: space[4], paddingTop: space[3] },
  bottom: { padding: space[4], gap: space[4] },
  dots: { flexDirection: "row", justifyContent: "center", gap: space[2] },
  dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.border },
  dotOn: { width: 24, backgroundColor: colors.primary },
});
