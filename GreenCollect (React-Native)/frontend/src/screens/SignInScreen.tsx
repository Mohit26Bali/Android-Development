import { AuthScreenBody } from "../components/account/AuthScreenBody";
import { Field, PasswordField } from "../components/common/Field";
import { isEmail, useAuthForm } from "../hooks/useAuthForm";
import type { ScreenProps } from "../navigation/types";
import { signIn } from "../services/account";

export function SignInScreen({ navigation }: ScreenProps<"SignIn">) {
  const form = useAuthForm(
    { email: "", password: "" },
    (v) => ({ email: isEmail(v.email) ? undefined : "Enter your email address", password: v.password ? undefined : "Enter your password" }),
    (v) => signIn(v.email.trim(), v.password),
    () => navigation.reset({ routes: [{ name: "Tabs" }] }),
  );
  return (
    <AuthScreenBody title="Sign in" text="For residents, collectors and society managers." problem={form.problem} action="Sign in" busy={form.busy} onSubmit={form.submit} other="Create an account" onOther={() => navigation.replace("SignUp")}>
      <Field label="Email" value={form.values.email} onChangeText={form.change("email")} error={form.errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" returnKeyType="next" />
      <PasswordField label="Password" value={form.values.password} onChangeText={form.change("password")} error={form.errors.password} autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={form.submit} />
    </AuthScreenBody>
  );
}
