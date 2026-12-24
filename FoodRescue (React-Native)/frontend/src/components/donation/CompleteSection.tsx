// The "Mark as collected" part of the details screen, for the operator.
import { Alert } from "react-native";

import { Donation } from "../../models/donation";
import { useCompleteDonation } from "../../hooks/useCompleteDonation";
import { Button } from "../common/Button";
import { InlineMessage } from "../feedback/InlineMessage";

interface CompleteSectionProps {
  donation: Donation;
  onFinished: () => void; // reload the screen so it shows the new status
}

export function CompleteSection({ donation, onFinished }: CompleteSectionProps) {
  const { submitting, error, complete } = useCompleteDonation(donation.id, onFinished);

  if (donation.status === "AVAILABLE") return <InlineMessage kind="info" message="Nobody has reserved this donation yet." />;
  if (donation.status === "WITHDRAWN") return <InlineMessage kind="info" message="The donor withdrew this donation." />;
  if (donation.status === "COMPLETED") return <InlineMessage kind="success" message="This donation has been collected." />;

  // Ask first: it cannot be undone
  const confirm = () =>
    Alert.alert("Mark as collected?", "Do this once the organisation has picked up the food. It cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Mark collected", onPress: () => void complete() },
    ]);

  return (
    <>
      {error ? <InlineMessage kind="error" message={error} /> : null}
      <Button title="Mark as collected" size="lg" onPress={confirm} loading={submitting} />
    </>
  );
}
