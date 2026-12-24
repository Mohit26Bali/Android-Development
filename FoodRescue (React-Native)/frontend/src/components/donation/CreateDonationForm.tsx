// The fields of the "Create donation" form. The state and sending are in hooks/useCreateDonation.
import { StyleSheet, View } from "react-native";

import { useCreateDonation } from "../../hooks/useCreateDonation";
import { Donation } from "../../models/donation";
import { spacing } from "../../theme";
import { Button } from "../common/Button";
import { TextField } from "../common/TextField";
import { InlineMessage } from "../feedback/InlineMessage";
import { CategoryPicker } from "./CategoryPicker";
import { DonationPreview } from "./DonationPreview";
import { photoUri } from "../../utils/photos";
import { PhotoPicker } from "./PhotoPicker";
import { PickupTimePicker } from "./PickupTimePicker";
import { QuantityStepper } from "./QuantityStepper";
import { UnitChips } from "./UnitChips";

type FormState = ReturnType<typeof useCreateDonation>;

// `editing`: the donation being changed. The same form is used; the category is locked and the time can be kept.
export function CreateDonationForm({ form, editing }: { form: FormState; editing?: Donation }) {
  const { values, errors, formError, submitting, shakeSignal, setField, submit, picker } = form;
  const off = !submitting;

  return (
    <View style={styles.container}>
      {formError ? <InlineMessage kind="error" message={formError} /> : null}

      <TextField label="Food name" value={values.title} onChangeText={(t) => setField("title", t)} error={errors.title} shakeSignal={shakeSignal} placeholder="For example: vegetable biryani" maxLength={120} showCount editable={off} />

      <CategoryPicker selected={values.category} onSelect={(c) => setField("category", c)} error={errors.category} shakeSignal={shakeSignal} locked={!!editing} />

      <PhotoPicker picker={picker} disabled={submitting} existingPhotoUrl={editing?.photoUrl ?? null} />

      <View style={styles.row}>
        <QuantityStepper value={values.quantity} onChange={(q) => setField("quantity", q)} error={errors.quantity} shakeSignal={shakeSignal} editable={off} />
        <TextField containerStyle={styles.unit} label="Unit" value={values.unit} onChangeText={(t) => setField("unit", t)} error={errors.unit} shakeSignal={shakeSignal} placeholder="kg, trays..." maxLength={30} editable={off} />
      </View>
      <UnitChips unit={values.unit} onPick={(u) => setField("unit", u)} />

      <TextField label="Pickup location" value={values.pickupLocation} onChangeText={(t) => setField("pickupLocation", t)} error={errors.pickupLocation} shakeSignal={shakeSignal} placeholder="Address or landmark" maxLength={255} editable={off} />

      <PickupTimePicker hours={values.hours} onSelect={(h) => setField("hours", h)} error={errors.hours} keepUntil={editing?.availableUntil} />

      <TextField label="Notes (optional)" value={values.description} onChangeText={(t) => setField("description", t)} error={errors.description} shakeSignal={shakeSignal} multiline maxLength={1000} showCount placeholder="Anything the organisation should know" editable={off} />

      <TextField label="Allergen note (optional)" value={values.allergenNote} onChangeText={(t) => setField("allergenNote", t)} error={errors.allergenNote} shakeSignal={shakeSignal} placeholder="For example: contains nuts and milk" helper={"Shown in a highlighted box. If empty, organisations see 'not stated by the donor'."} maxLength={255} showCount editable={off} />

      <DonationPreview values={values} photoUri={picker.photo?.uri ?? photoUri(editing?.photoUrl)} />

      <Button title={editing ? "Save changes" : "Create donation"} size="lg" onPress={submit} loading={submitting} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.base },
  row: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
  unit: { flex: 1 },
});
