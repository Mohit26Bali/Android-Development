// "My donations": the donor's own donations with their status, filtered by a sliding switcher.
import { useMemo, useState } from "react";

import { LoadedList } from "../components/common/LoadedList";
import { SegmentedControl } from "../components/common/SegmentedControl";
import { DonationCard } from "../components/donation/DonationCard";
import { EmptyState } from "../components/feedback/EmptyState";
import { useMyDonations } from "../hooks/useMyDonations";
import { useNow } from "../hooks/useNow";
import { DonorTabScreenProps } from "../navigation/types";
import { emptyFilterMessage, filterByStatus, STATUS_FILTER_OPTIONS, StatusFilter, summarizeStatuses } from "../utils/donations";

export function MyDonationsScreen({ navigation }: DonorTabScreenProps<"MyDonations">) {
  const { data, loading, refreshing, error, refresh, retry } = useMyDonations();
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const now = useNow();
  const visible = useMemo(() => (data ? filterByStatus(data, filter, now) : null), [data, filter, now]);
  const hasAny = !!data && data.length > 0;
  const noMatch = emptyFilterMessage(filter);

  return (
    <LoadedList
      data={visible}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRefresh={refresh}
      onRetry={retry}
      loadingMessage="Loading your donations..."
      keyExtractor={(donation) => String(donation.id)}
      header={hasAny ? <SegmentedControl label="Filter your donations by status" options={STATUS_FILTER_OPTIONS} value={filter} onChange={setFilter} /> : undefined}
      summary={hasAny ? summarizeStatuses(data!, now) : undefined}
      renderItem={(donation) => (
        <DonationCard donation={donation} showStatus onPress={() => navigation.navigate("DonationDetails", { donationId: donation.id })} />
      )}
      empty={
        hasAny ? (
          <EmptyState icon="donations" title={noMatch.title} message={noMatch.message} actionTitle="Show all" onAction={() => setFilter("ALL")} />
        ) : (
          <EmptyState
            icon="donations"
            title="You have not shared any food yet"
            message="Publish a donation and you can follow its status here."
            actionTitle="Donate food"
            onAction={() => navigation.navigate("CreateDonation")}
          />
        )
      }
    />
  );
}
