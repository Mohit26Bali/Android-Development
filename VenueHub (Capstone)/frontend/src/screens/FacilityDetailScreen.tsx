/**
 * FacilityDetailScreen.tsx: one facility in full: picture, what it is, where, when, how many, and the house rules.
 *
 * Layer:   screen
 * Uses:    hooks/useFacility (loads by id), BookingSection (choose a time and book), components (FacilityImage, Chip, InfoRow, BackButton, EmptyState,
 *          ScreenFrame), utils/facilities (the words), expo-router (the id in the address, going back)
 * Used by: app/(app)/facility/[id].tsx, the route "/facility/3"
 * Why:     the design system says rules are shown BEFORE booking, so a member knows what they agree to. The id comes
 *          from the address; if it is not a number or the facility is gone, the backend answers 404 and the
 *          screen shows that instead of crashing. Below the facts, BookingSection lets the member choose a day and
 *          a time and book it.
 */
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { BackButton } from "@/components/common/BackButton";
import { Chip } from "@/components/common/Chip";
import { EmptyState } from "@/components/common/EmptyState";
import { InfoRow } from "@/components/common/InfoRow";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { PhotoGallery } from "@/components/facility/PhotoGallery";
import { FacilitySkeleton } from "@/components/facility/FacilitySkeleton";
import { useFacility } from "@/hooks/useFacility";
import { useGallery } from "@/hooks/useGallery";
import { BookingSection } from "./BookingSection";
import { ReviewsSection } from "./ReviewsSection";
import { colors, radius, space, type } from "@/theme";
import { describeCapacity, describeHours, describeLongest, facilityTypeLabel } from "@/utils/facilities";
import { describePrice } from "@/utils/money";

export function FacilityDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: facility, loading, error, reload } = useFacility(Number(id));
  const gallery = useGallery(Number(id));

  function renderBody() {
    if (loading) return <FacilitySkeleton />;
    if (error || !facility) {
      return <EmptyState illustration="offline" title="We could not open this facility" message={error ?? "It may no longer be available."} actionLabel="Try again" onAction={reload} />;
    }
    return (
      <View style={styles.gap}>
        <View style={styles.picture}>
          <PhotoGallery name={facility.name} facilityType={facility.type} mainPhotoUri={facility.photoUri} photos={gallery.photos} />
        </View>
        <View style={styles.titleBlock}>
          <Chip label={facilityTypeLabel(facility.type)} />
          <Text style={styles.title}>{facility.name}</Text>
          <Text style={styles.description}>{facility.description}</Text>
        </View>
        <View style={styles.facts}>
          <InfoRow icon="map-pin" label="Where" value={facility.location} />
          <InfoRow icon="clock" label="Open every day" value={describeHours(facility.openingTime, facility.closingTime)} />
          <InfoRow icon="users" label="Space" value={describeCapacity(facility.capacity)} />
          <InfoRow icon="ticket" label="Price" value={describePrice(facility.pricePerHourPaise)} />
          <InfoRow icon="calendar-days" label="Booking length" value={describeLongest(facility.maxHours)} />
        </View>
        <View style={styles.rules}>
          <Text style={styles.rulesHeading}>House rules</Text>
          <Text style={styles.rulesText}>{facility.rules}</Text>
        </View>
        <BookingSection facility={facility} />
        <ReviewsSection facilityId={facility.id} facilityName={facility.name} />
      </View>
    );
  }

  return (
    <ScreenFrame edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BackButton onPress={() => router.back()} />
        {renderBody()}
      </ScrollView>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6], gap: space[2] },
  gap: { gap: space[5] },
  picture: { borderRadius: radius.lg, overflow: "hidden" },
  titleBlock: { gap: space[2] },
  title: { ...type.display, color: colors.text },
  description: { ...type.body, color: colors.textMuted },
  facts: { gap: space[4] },
  rules: { gap: space[2], padding: space[4], borderRadius: radius.lg, backgroundColor: colors.surfaceSunken },
  rulesHeading: { ...type.subtitle, color: colors.text },
  rulesText: { ...type.body, color: colors.text },
});
