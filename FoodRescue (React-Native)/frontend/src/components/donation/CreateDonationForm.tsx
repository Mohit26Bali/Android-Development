// The fields of the "Create donation" form. The state and sending are in hooks/useCreateDonation.
import { StyleSheet, View } from "react-native";

import { spacing } from "../../theme";
import { Button } from "../common/Button";
import { TextField } from "../common/TextField";
import { InlineMessage } from "../feedback/InlineMessage";
import { CategoryPicker } from "./CategoryPicker";
import { PickupTimePicker } from "./PickupTimePicker";
import { useCreateDonation } from "../../hooks/useCreateDonation";

type FormState = ReturnType<typeof useCreateDonation>;

export function CreateDonationForm({ form }: { form: FormState }) {
  const { values, errors, formError, submitting, setField, submit } = form;

  return (
    <View style={styles.container}>
      {formError ? <InlineMessage kind="error" message={formError} /> : null}

      <TextField label="Food name" value={values.title} onChangeText={(t) => setField("title", t)} error={errors.title} placeholder="For example: vegetable biryani" maxLength={120} editable={!submitting} />

      <CategoryPicker selected={values.category} onSelect={(c) => setField("category", c)} error={errors.category} />

      <View style={styles.row}>
        <TextField containerStyle={styles.quantity} label="Quantity" value={values.quantity} onChangeText={(t) => setField("quantity", t)} error={errors.quantity} keyboardType="number-pad" placeholder="30" maxLength={6} editable={!submitting} />
        <TextField containerStyle={styles.unit} label="Unit" value={values.unit} onChangeText={(t) => setField("unit", t)} error={errors.unit} placeholder="kg, trays, loaves" maxLength={30} editable={!submitting} />
      </View>

      <TextField label="Pickup location" value={values.pickupLocation} onChangeText={(t) => setField("pickupLocation", t)} error={errors.pickupLocation} placeholder="Address or landmark" maxLength={255} editable={!submitting} />

      <PickupTimePicker hours={values.hours} onSelect={(h) => setField("hours", h)} error={errors.hours} />

      <TextField label="Notes (optional)" value={values.description} onChangeText={(t) => setField("description", t)} error={errors.description} multiline maxLength={1000} placeholder="Anything the organisation should know" editable={!submitting} />

      <TextField label="Allergen note (optional)" value={values.allergenNote} onChangeText={(t) => setField("allergenNote", t)} error={errors.allergenNote} placeholder="For example: contains nuts and milk" helper={"Shown to organisations in a highlighted box. If you leave it empty they see 'not stated by the donor'."} maxLength={255} editable={!submitting} />

      <Button title="Create donation" size="lg" onPress={submit} loading={submitting} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.base },
  row: { flexDirection: "row", gap: spacing.md },
  quantity: { flex: 1 },
  unit: { flex: 2 },
});
