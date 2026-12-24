// "Edit donation": the Create form, filled in. Reached from the donor's own details screen. Layout only.
import { NativeStackScreenProps } from "@react-navigation/native-stack";

import { FormScreen } from "../components/common/FormScreen";
import { CreateDonationForm } from "../components/donation/CreateDonationForm";
import { toastStore } from "../context/toastStore";
import { useEditDonation } from "../hooks/useEditDonation";
import { AppStackParamList } from "../navigation/types";

type Props = NativeStackScreenProps<AppStackParamList, "EditDonation">;

export function EditDonationScreen({ route, navigation }: Props) {
  const { donation } = route.params;
  const form = useEditDonation(donation, ({ photoFailed }) => {
    if (photoFailed) toastStore.show(`Changes saved, but the new photo was not added. ${photoFailed}`, "error", 5000);
    else toastStore.show("Changes saved.");
    navigation.goBack(); // the details screen reloads itself when it comes back
  });

  return (
    <FormScreen>
      <CreateDonationForm form={form} editing={donation} />
    </FormScreen>
  );
}
