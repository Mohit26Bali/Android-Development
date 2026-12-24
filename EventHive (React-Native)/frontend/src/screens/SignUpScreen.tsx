import { AuthScreenBody } from "../components/account/AuthScreenBody";
import { Field, PasswordField } from "../components/common/Field";
import { isEmail, useAuthForm } from "../hooks/useAuthForm";
import type { ScreenProps } from "../navigation/types";
import { signUp } from "../services/account";

function passwordProblem(p: string): string | undefined {
  if (p.length < 8 || p.length > 72) return "Use 8 to 72 characters";
  return /\p{L}/u.test(p) && /\d/.test(p) ? undefined : "Use at least one letter and one number";
}

/** Always makes a participant's account. Organisers' accounts are not made in the app. */
export function SignUpScreen({ navigation }: ScreenProps<"SignUp">) {
  const form = useAuthForm(
    { name: "", email: "", password: "" },
    (v) => ({
      name: v.name.trim() ? undefined : "Enter your name",
      email: isEmail(v.email) ? undefined : "Enter your email address",
      password: passwordProblem(v.password),
    }),
    (v) => signUp({ name: v.name.trim(), email: v.email.trim(), password: v.password }),
    () => navigation.reset({ routes: [{ name: "Tabs" }] }),
  );
  return (
    <AuthScreenBody title="Create account" text="Get a seat, and find it again on every phone." problem={form.problem} action="Create account" busy={form.busy} onSubmit={form.submit} other="I already have an account" onOther={() => navigation.replace("SignIn")}>
      <Field label="Name" value={form.values.name} onChangeText={form.change("name")} error={form.errors.name} maxLength={60} autoCapitalize="words" autoComplete="name" textContentType="name" />
      <Field label="Email" value={form.values.email} onChangeText={form.change("email")} error={form.errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" />
      <PasswordField label="Password" value={form.values.password} onChangeText={form.change("password")} error={form.errors.password} hint="At least 8 characters, with a letter and a number." autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={form.submit} />
    </AuthScreenBody>
  );
}
