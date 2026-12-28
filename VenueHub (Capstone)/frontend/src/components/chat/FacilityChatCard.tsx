/**
 * FacilityChatCard.tsx: a facility as a compact card under an assistant answer: photo, name, price and stars.
 *
 * Layer:   component
 * Uses:    expo-image, Illustration (the drawing when there is no photo), StarRating, PressScale, theme, utils/money
 * Used by: ChatMessage
 * Why:     the rating and the price come from the database through the assistant's tool. Tapping opens the facility.
 */
import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Illustration } from "@/components/common/Illustration";
import { PressScale } from "@/components/motion/PressScale";
import { StarRating } from "@/components/review/StarRating";
import { ChatFacilityCard } from "@/models/chat";
import { colors, radius, space, type } from "@/theme";
import { illustrationFor } from "@/utils/facilities";
import { describePrice } from "@/utils/money";

export function FacilityChatCard({ card, onPress }: { card: ChatFacilityCard; onPress: () => void }) {
  const [failed, setFailed] = useState(false);
  return (
    <PressScale
      wrapperStyle={styles.wrap}
      scaleTo={0.98}
      feel="light"
      accessibilityRole="button"
      accessibilityLabel={`${card.name}, ${describePrice(card.pricePerHourPaise)}${card.ratingCount > 0 ? `, rated ${card.averageRating} from ${card.ratingCount} reviews` : ""}. Opens the facility`}
      onPress={onPress}
      style={styles.card}
    >
      {/* the picture fills its box (cropped, never squeezed); the plan drawing shows when there is no photo or it fails to load */}
      <View style={styles.photo}>
        {card.photoUri && !failed ? (
          <Image source={{ uri: card.photoUri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} onError={() => setFailed(true)} accessibilityLabel={`Photo of ${card.name}`} />
        ) : (
          <Illustration name={illustrationFor(card.type)} />
        )}
      </View>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>{card.name}</Text>
        <Text style={styles.meta} numberOfLines={1}>{card.location}</Text>
        <Text style={styles.price}>{describePrice(card.pricePerHourPaise)}</Text>
        {card.ratingCount > 0 ? <StarRating rating={card.averageRating} count={card.ratingCount} size={12} showNumber /> : <Text style={styles.meta}>No reviews yet</Text>}
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: "stretch" }, // the animated wrapper must fill the column too, or the card shrinks to nothing
  card: { alignSelf: "stretch", flexDirection: "row", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: "hidden" },
  photo: { width: 96, minHeight: 96, backgroundColor: colors.surfaceSunken, overflow: "hidden" },
  body: { flex: 1, gap: 2, padding: space[3] },
  title: { ...type.subtitle, color: colors.text },
  meta: { ...type.bodySmall, color: colors.textMuted },
  price: { ...type.label, color: colors.primary },
});
