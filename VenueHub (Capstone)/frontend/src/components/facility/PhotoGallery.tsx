/**
 * PhotoGallery.tsx: the facility's pictures as a swipeable strip with dots and a "2 / 5" counter.
 *
 * Layer:   component
 * Uses:    expo-image (caching, fade-in), FacilityImage (fallback), theme
 * Used by: FacilityDetailScreen
 * Why:     one photo says what a place looks like; three say whether to book it. With no extra pictures it is simply the
 *          main photo (or the drawing for the type), so nothing changes for facilities without a gallery.
 */
import { Image } from "expo-image";
import { useState } from "react";
import { FlatList, LayoutChangeEvent, StyleSheet, Text, View } from "react-native";

import { FacilityType, GalleryPhoto } from "@/models/facility";
import { colors, radius, space, type } from "@/theme";
import { FacilityImage } from "./FacilityImage";

interface Props {
  name: string;
  facilityType: FacilityType;
  mainPhotoUri: string | null;
  photos: GalleryPhoto[];
}

export function PhotoGallery({ name, facilityType, mainPhotoUri, photos }: Props) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  if (photos.length < 2) return <FacilityImage name={name} type={facilityType} photoUri={mainPhotoUri} />;

  return (
    <View style={styles.frame} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <FlatList
          data={photos}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(p) => p.uri}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item, index: i }) => (
            <Image source={{ uri: item.uri }} style={{ width, aspectRatio: 3 / 2 }} contentFit="cover" transition={250} accessibilityLabel={`Photo ${i + 1} of ${photos.length} of ${name}`} />
          )}
        />
      ) : null}
      <View style={styles.counter} pointerEvents="none">
        <Text style={styles.counterText}>{index + 1} / {photos.length}</Text>
      </View>
      <View style={styles.dots} pointerEvents="none">
        {photos.map((p, i) => (
          <View key={p.uri} style={[styles.dot, i === index && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { backgroundColor: colors.surfaceSunken, aspectRatio: 3 / 2, overflow: "hidden" },
  counter: { position: "absolute", top: space[3], right: space[3], backgroundColor: "rgba(20, 43, 59, 0.7)", borderRadius: radius.full, paddingHorizontal: space[3], paddingVertical: 4 },
  counterText: { ...type.caption, color: colors.onSecondary },
  dots: { position: "absolute", bottom: space[3], left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.55)" },
  dotOn: { width: 20, backgroundColor: "#FFFFFF" },
});
