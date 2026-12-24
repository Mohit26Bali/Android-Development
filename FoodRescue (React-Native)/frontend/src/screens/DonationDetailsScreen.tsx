// Details of one donation: a parallax photo, the facts, and the action bar pinned to the bottom. Layout only.
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Animated, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DetailsHero } from "../components/donation/DetailsHero";
import { DonationActionBar } from "../components/donation/DonationActionBar";
import { DonationDetailsView } from "../components/donation/DonationDetailsView";
import { ErrorView } from "../components/feedback/ErrorView";
import { InlineMessage } from "../components/feedback/InlineMessage";
import { DetailsSkeleton } from "../components/feedback/SkeletonList";
import { useAuth } from "../context/AuthContext";
import { useDonationDetails } from "../hooks/useDonationDetails";
import { useScrollY } from "../hooks/useScrollY";
import { AppStackParamList } from "../navigation/types";
import { spacing, theme } from "../theme";

type Props = NativeStackScreenProps<AppStackParamList, "DonationDetails">;

export function DonationDetailsScreen({ route, navigation }: Props) {
  const { donationId } = route.params;
  const { session } = useAuth();
  const { data, loading, refreshing, error, refresh, retry } = useDonationDetails(donationId);
  const { scrollY, onScroll } = useScrollY();
  const insets = useSafeAreaInsets();

  if (loading) return <DetailsSkeleton />;
  if (error && !data) return <ErrorView message={error} onRetry={retry} />;
  if (!data || !session) return null;

  // Without the bottom bar (another donor's donation) the content itself must clear the Android buttons
  const hasBar = session.role !== "DONOR" || data.donorId === session.userId;

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        style={styles.scroll}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[theme.colors.primary]} />}
      >
        <DetailsHero donation={data} scrollY={scrollY} />
        <View style={[styles.body, !hasBar && { paddingBottom: spacing.base + insets.bottom }]}>
          {error ? <InlineMessage kind="error" message={`Could not refresh. ${error}`} /> : null}
          <DonationDetailsView donation={data} />
        </View>
      </Animated.ScrollView>

      <DonationActionBar
        donation={data}
        role={session.role}
        // replace: the confirmation takes this screen's place, so "back" never leads to a second reserve
        onReserved={(reservation) => navigation.replace("ReservationConfirmation", { reservation })}
        onChanged={refresh}
        userId={session.userId}
        onEdit={() => navigation.navigate("EditDonation", { donation: data })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  scroll: { flex: 1 },
  body: { padding: spacing.base, gap: spacing.base },
});
