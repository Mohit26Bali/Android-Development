// "My donations": the donor's own donations with their status, so they can see what happened to them.
import { LoadedList } from "../components/common/LoadedList";
import { DonationCard } from "../components/donation/DonationCard";
import { EmptyState } from "../components/feedback/EmptyState";
import { useMyDonations } from "../hooks/useMyDonations";
import { DonorTabScreenProps } from "../navigation/types";
import { summarizeStatuses } from "../utils/donations";

export function MyDonationsScreen({ navigation }: DonorTabScreenProps<"MyDonations">) {
  const { data, loading, refreshing, error, refresh, retry } = useMyDonations();

  return (
    <LoadedList
      data={data}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRefresh={refresh}
      onRetry={retry}
      loadingMessage="Loading your donations..."
      keyExtractor={(donation) => String(donation.id)}
      summary={data && data.length > 0 ? summarizeStatuses(data) : undefined}
      renderItem={(donation) => (
        <DonationCard donation={donation} showStatus onPress={() => navigation.navigate("DonationDetails", { donationId: donation.id })} />
      )}
      empty={
        <EmptyState
          icon="donations"
          title="You have not shared any food yet"
          message="Publish a donation and you can follow its status here."
          actionTitle="Donate food"
          onAction={() => navigation.navigate("CreateDonation")}
        />
      }
    />
  );
}
