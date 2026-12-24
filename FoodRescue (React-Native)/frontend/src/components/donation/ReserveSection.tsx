// The "Reserve" part of the details screen, for organisations.
// If the donation cannot be reserved it explains why instead of showing a button that would fail.
import { Reservation } from "../../models/reservation";
import { Donation } from "../../models/donation";
import { useReserve } from "../../hooks/useReserve";
import { useNow } from "../../hooks/useNow";
import { reserveBlockReason } from "../../utils/donations";
import { Button } from "../common/Button";
import { TextField } from "../common/TextField";
import { InlineMessage } from "../feedback/InlineMessage";

interface ReserveSectionProps {
  donation: Donation;
  onReserved: (reservation: Reservation) => void;
  onRefused: () => void; // someone else got it first: the screen reloads to show the real status
}

export function ReserveSection({ donation, onReserved, onRefused }: ReserveSectionProps) {
  const { note, setNote, submitting, error, reserve } = useReserve(donation.id, onReserved, onRefused);
  const blocked = reserveBlockReason(donation, useNow()); // switches to "ended" by itself if the time runs out while the screen is open

  if (blocked) return <InlineMessage kind="info" message={blocked} />;

  return (
    <>
      {error ? <InlineMessage kind="error" message={error} /> : null}
      <TextField
        label="Pickup note (optional)"
        value={note}
        onChangeText={setNote}
        placeholder="For example: our van arrives at 6 pm"
        helper="Saved with your reservation."
        maxLength={255}
        editable={!submitting}
      />
      <Button title="Reserve this donation" size="lg" onPress={reserve} loading={submitting} />
    </>
  );
}
