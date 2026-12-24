// "Donate": the form a donor uses to publish food. Layout only; the logic is in useCreateDonation.
import { FormScreen } from "../components/common/FormScreen";
import { CreateDonationForm } from "../components/donation/CreateDonationForm";
import { toastStore } from "../context/toastStore";
import { useCreateDonation } from "../hooks/useCreateDonation";
import { DonorTabScreenProps } from "../navigation/types";

export function CreateDonationScreen({ navigation }: DonorTabScreenProps<"CreateDonation">) {
  const form = useCreateDonation(({ photoFailed }) => {
    if (photoFailed) toastStore.show(`Donation published, but the photo was not added. ${photoFailed}`, "error", 5000);
    else toastStore.show("Donation published. Organisations can reserve it now.");
    navigation.navigate("MyDonations");
  });

  return (
    <FormScreen inTab>
      <CreateDonationForm form={form} />
    </FormScreen>
  );
}
