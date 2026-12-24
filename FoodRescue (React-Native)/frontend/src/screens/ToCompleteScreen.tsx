// Operator: donations that are reserved and waiting to be collected. Open one to mark it collected.
import { LoadedList } from "../components/common/LoadedList";
import { DonationCard } from "../components/donation/DonationCard";
import { EmptyState } from "../components/feedback/EmptyState";
import { useReservedDonations } from "../hooks/useReservedDonations";
import { OperatorTabScreenProps } from "../navigation/types";

export function ToCompleteScreen({ navigation }: OperatorTabScreenProps<"ToComplete">) {
  const { data, loading, refreshing, error, refresh, retry } = useReservedDonations();

  return (
    <LoadedList
      data={data}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRefresh={refresh}
      onRetry={retry}
      loadingMessage="Loading donations..."
      keyExtractor={(donation) => String(donation.id)}
      summary={data && data.length > 0 ? `${data.length} waiting for pickup` : undefined}
      renderItem={(donation) => (
        <DonationCard donation={donation} showStatus onPress={() => navigation.navigate("DonationDetails", { donationId: donation.id })} />
      )}
      empty={<EmptyState icon="reserve" title="Nothing waiting for pickup" message="Reserved donations will appear here. Pull down to refresh." />}
    />
  );
}
