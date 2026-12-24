import { AuthScreenBody } from "../components/account/AuthScreenBody";
import { Field, PasswordField } from "../components/common/Field";
import { isEmail, useAuthForm } from "../hooks/useAuthForm";
import type { ScreenProps } from "../navigation/types";
import { signUp } from "../services/account";

function passwordProblem(p: string): string | undefined {
  if (p.length < 8 || p.length > 72) return "Use 8 to 72 characters";
  return /\p{L}/u.test(p) && /\d/.test(p) ? undefined : "Use at least one letter and one number";
}

export function SignUpScreen({ navigation }: ScreenProps<"SignUp">) {
  const form = useAuthForm(
    { name: "", email: "", password: "" },
    (v) => ({
      name: v.name.trim() ? undefined : "Enter your name",
      email: isEmail(v.email) ? undefined : "Enter your email address",
      password: passwordProblem(v.password),
    }),
    (v) => signUp(v.name.trim(), v.email.trim(), v.password),
    // From the welcome screen into the app, otherwise back to what the person was doing
    () => (navigation.getState().routes[0]?.name === "Welcome" ? navigation.reset({ routes: [{ name: "Tabs" }] }) : navigation.goBack()),
  );
  return (
    <AuthScreenBody
      title="Join in"
      text="With an account you can show others the bus you are on."
      problem={form.problem}
      action="Create account"
      busy={form.busy}
      onSubmit={form.submit}
      other="I already have an account"
      onOther={() => navigation.replace("SignIn")}
    >
      <Field label="Name" value={form.values.name} onChangeText={form.change("name")} error={form.errors.name} hint="Only you see this." maxLength={60} autoCapitalize="words" autoComplete="name" textContentType="name" returnKeyType="next" />
      <Field label="Email" value={form.values.email} onChangeText={form.change("email")} error={form.errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" returnKeyType="next" />
      <PasswordField label="Password" value={form.values.password} onChangeText={form.change("password")} error={form.errors.password} hint="At least 8 characters, with a letter and a number." autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={form.submit} />
    </AuthScreenBody>
  );
}
