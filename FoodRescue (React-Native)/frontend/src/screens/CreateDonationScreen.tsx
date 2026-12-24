// "Donate": the form a donor uses to publish food. Layout only; the logic is in useCreateDonation.
import { Alert } from "react-native";

import { FormScreen } from "../components/common/FormScreen";
import { CreateDonationForm } from "../components/donation/CreateDonationForm";
import { useCreateDonation } from "../hooks/useCreateDonation";
import { DonorTabScreenProps } from "../navigation/types";

export function CreateDonationScreen({ navigation }: DonorTabScreenProps<"CreateDonation">) {
  const form = useCreateDonation(() => {
    // Tell the donor it worked, then show their list where the new donation now sits at the top
    Alert.alert("Donation published", "Organisations can now see it and reserve it.");
    navigation.navigate("MyDonations");
  });

  return (
    <FormScreen>
      <CreateDonationForm form={form} />
    </FormScreen>
  );
}
