// Details of one donation, plus what the viewer can do with it. Layout only.
//   organisation -> Reserve      operator -> Mark collected      donor -> just watches the status
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RefreshControl, ScrollView, StyleSheet } from "react-native";

import { DonationActions } from "../components/donation/DonationActions";
import { DonationDetailsView } from "../components/donation/DonationDetailsView";
import { ErrorView } from "../components/feedback/ErrorView";
import { InlineMessage } from "../components/feedback/InlineMessage";
import { LoadingView } from "../components/feedback/LoadingView";
import { useAuth } from "../context/AuthContext";
import { useDonationDetails } from "../hooks/useDonationDetails";
import { AppStackParamList } from "../navigation/types";
import { spacing, theme } from "../theme";

type Props = NativeStackScreenProps<AppStackParamList, "DonationDetails">;

export function DonationDetailsScreen({ route, navigation }: Props) {
  const { donationId } = route.params;
  const { session } = useAuth();
  const { data, loading, refreshing, error, refresh, retry } = useDonationDetails(donationId);

  if (loading) return <LoadingView message="Loading donation..." />;
  if (error && !data) return <ErrorView message={error} onRetry={retry} />;
  if (!data || !session) return null;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[theme.colors.primary]} />}
    >
      {error ? <InlineMessage kind="error" message={`Could not refresh. ${error}`} /> : null}
      <DonationDetailsView donation={data} />
      <DonationActions
        donation={data}
        role={session.role}
        // replace: the confirmation takes this screen's place, so "back" never leads to a second reserve
        onReserved={(reservation) => navigation.replace("ReservationConfirmation", { reservation })}
        onChanged={refresh}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: spacing.base, gap: spacing.base },
});
