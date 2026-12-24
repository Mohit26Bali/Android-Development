// Sign-up: create a donor or an organisation account. Layout only; the logic is in useSignUpForm.
import { NativeStackScreenProps } from "@react-navigation/native-stack";

import { AccountTypePicker } from "../components/auth/AccountTypePicker";
import { OrganisationPicker } from "../components/auth/OrganisationPicker";
import { Button } from "../components/common/Button";
import { FormScreen } from "../components/common/FormScreen";
import { TextField } from "../components/common/TextField";
import { InlineMessage } from "../components/feedback/InlineMessage";
import { useSignUpForm } from "../hooks/useSignUpForm";
import { AuthStackParamList } from "../navigation/types";

type Props = NativeStackScreenProps<AuthStackParamList, "SignUp">;

export function SignUpScreen({ navigation }: Props) {
  const { values, errors, formError, submitting, setField, submit } = useSignUpForm();

  return (
    <FormScreen>
      {formError ? <InlineMessage kind="error" message={formError} /> : null}

      <AccountTypePicker selected={values.accountType} onSelect={(type) => setField("accountType", type)} />

      {/* Only organisations pick one from the list */}
      {values.accountType === "ORGANISATION" ? (
        <OrganisationPicker selectedId={values.organisationId} onSelect={(id) => setField("organisationId", id)} error={errors.organisationId} />
      ) : null}

      <TextField label="Your name" value={values.name} onChangeText={(t) => setField("name", t)} error={errors.name} autoComplete="name" autoCapitalize="words" maxLength={100} editable={!submitting} />
      <TextField label="Email" value={values.email} onChangeText={(t) => setField("email", t)} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" editable={!submitting} />
      <TextField
        label="Password"
        value={values.password}
        onChangeText={(t) => setField("password", t)}
        error={errors.password}
        helper="At least 8 characters."
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={submit}
        maxLength={72}
        editable={!submitting}
      />

      <Button title="Create account" size="lg" onPress={submit} loading={submitting} />
      <Button title="I already have an account" variant="ghost" onPress={() => navigation.goBack()} disabled={submitting} />
    </FormScreen>
  );
}
