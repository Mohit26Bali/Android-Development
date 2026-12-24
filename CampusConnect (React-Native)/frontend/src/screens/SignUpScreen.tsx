import { AuthScreenBody } from "../components/account/AuthScreenBody";
import { Field, PasswordField } from "../components/common/Field";
import { isEmail, useAuthForm } from "../hooks/useAuthForm";
import type { ScreenProps } from "../navigation/types";
import { signUp } from "../services/account";
import { isPhone } from "../utils/person";

function passwordProblem(p: string): string | undefined {
  if (p.length < 8 || p.length > 72) return "Use 8 to 72 characters";
  return /\p{L}/u.test(p) && /\d/.test(p) ? undefined : "Use at least one letter and one number";
}

/** Always makes a student account. Desk accounts are not made in the app. */
export function SignUpScreen({ navigation }: ScreenProps<"SignUp">) {
  const form = useAuthForm(
    { name: "", contact: "", email: "", password: "" },
    (v) => ({
      name: v.name.trim() ? undefined : "Enter your name",
      contact: isPhone(v.contact) ? undefined : "Enter a phone number for the desk",
      email: isEmail(v.email) ? undefined : "Enter your email address",
      password: passwordProblem(v.password),
    }),
    (v) => signUp({ name: v.name.trim(), email: v.email.trim(), password: v.password, contact: v.contact.trim() }),
    () => navigation.reset({ routes: [{ name: "Tabs" }] }),
  );
  return (
    <AuthScreenBody title="Create account" text="See your posts, claims and pickup codes on every phone." problem={form.problem} action="Create account" busy={form.busy} onSubmit={form.submit} other="I already have an account" onOther={() => navigation.replace("SignIn")}>
      <Field label="Name" value={form.values.name} onChangeText={form.change("name")} error={form.errors.name} maxLength={60} autoCapitalize="words" autoComplete="name" textContentType="name" />
      <Field label="Phone" value={form.values.contact} onChangeText={form.change("contact")} error={form.errors.contact} maxLength={19} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" hint="Only the desk sees this." />
      <Field label="Email" value={form.values.email} onChangeText={form.change("email")} error={form.errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" />
      <PasswordField label="Password" value={form.values.password} onChangeText={form.change("password")} error={form.errors.password} hint="At least 8 characters, with a letter and a number." autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={form.submit} />
    </AuthScreenBody>
  );
}
