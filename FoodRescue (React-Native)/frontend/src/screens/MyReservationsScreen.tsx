// "My reservations": what the logged-in organisation has reserved. Layout only.
import { LoadedList } from "../components/common/LoadedList";
import { EmptyState } from "../components/feedback/EmptyState";
import { ReservationCard } from "../components/reservation/ReservationCard";
import { useMyReservations } from "../hooks/useMyReservations";
import { OrganisationTabScreenProps } from "../navigation/types";

export function MyReservationsScreen({ navigation }: OrganisationTabScreenProps<"MyReservations">) {
  const { data, loading, refreshing, error, refresh, retry } = useMyReservations();

  return (
    <LoadedList
      data={data}
      loading={loading}
      refreshing={refreshing}
      error={error}
      onRefresh={refresh}
      onRetry={retry}
      loadingMessage="Loading your reservations..."
      keyExtractor={(reservation) => String(reservation.id)}
      summary={data && data.length > 0 ? `${data.length} ${data.length === 1 ? "reservation" : "reservations"}` : undefined}
      renderItem={(reservation) => (
        <ReservationCard
          reservation={reservation}
          onPress={() => navigation.navigate("DonationDetails", { donationId: reservation.donation.id })}
          onChanged={refresh}
        />
      )}
      empty={
        <EmptyState
          icon="reservations"
          title="No reservations yet"
          message="Reserve a donation and it will show up here."
          actionTitle="Browse donations"
          onAction={() => navigation.navigate("Discover")}
        />
      }
    />
  );
}
