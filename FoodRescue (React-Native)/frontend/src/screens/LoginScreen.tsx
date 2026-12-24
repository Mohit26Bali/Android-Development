// Login screen. Kept thin: layout only. The logic is in hooks/useLoginForm.
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useRef } from "react";
import { TextInputInstance } from "react-native";

import { BrandHeader } from "../components/auth/BrandHeader";
import { DemoLoginButtons } from "../components/auth/DemoLoginButtons";
import { Button } from "../components/common/Button";
import { FormScreen } from "../components/common/FormScreen";
import { TextField } from "../components/common/TextField";
import { InlineMessage } from "../components/feedback/InlineMessage";
import { useLoginForm } from "../hooks/useLoginForm";
import { AuthStackParamList } from "../navigation/types";
import { SHOW_DEMO_LOGINS } from "../services/config";

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

export function LoginScreen({ navigation }: Props) {
  const form = useLoginForm();
  const passwordInput = useRef<TextInputInstance>(null);

  return (
    <FormScreen>
      <BrandHeader />

      {form.notice ? <InlineMessage kind="info" message={form.notice} /> : null}
      {form.formError ? <InlineMessage kind="error" message={form.formError} /> : null}

      <TextField
        label="Email"
        value={form.email}
        onChangeText={form.setEmail}
        error={form.errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        returnKeyType="next"
        onSubmitEditing={() => passwordInput.current?.focus()}
        editable={!form.submitting}
      />
      <TextField
        label="Password"
        value={form.password}
        onChangeText={form.setPassword}
        error={form.errors.password}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={form.submit}
        inputRef={passwordInput}
        editable={!form.submitting}
      />

      <Button title="Log in" onPress={form.submit} loading={form.submitting} size="lg" />
      <Button title="Create an account" variant="ghost" onPress={() => navigation.navigate("SignUp")} disabled={form.submitting} />

      {SHOW_DEMO_LOGINS ? <DemoLoginButtons onPick={form.loginAs} disabled={form.submitting} /> : null}
    </FormScreen>
  );
}
