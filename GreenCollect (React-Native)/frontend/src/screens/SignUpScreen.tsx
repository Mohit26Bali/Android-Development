import { View } from "react-native";

import { AuthScreenBody } from "../components/account/AuthScreenBody";
import { ChoiceRow } from "../components/common/ChoiceRow";
import { Field, FieldError, PasswordField } from "../components/common/Field";
import { SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { useSocieties } from "../hooks/queries";
import { isEmail, useAuthForm } from "../hooks/useAuthForm";
import type { ScreenProps } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { signUp } from "../services/account";

function passwordProblem(p: string): string | undefined {
  if (p.length < 8 || p.length > 72) return "Use 8 to 72 characters";
  return /\p{L}/u.test(p) && /\d/.test(p) ? undefined : "Use at least one letter and one number";
}

/** Always makes a resident. Collectors and managers are not made in the app. */
export function SignUpScreen({ navigation }: ScreenProps<"SignUp">) {
  const societies = useSocieties();
  const form = useAuthForm(
    { name: "", email: "", password: "", societyId: "", home: "", contact: "" },
    (v) => ({
      name: v.name.trim() ? undefined : "Enter your name",
      email: isEmail(v.email) ? undefined : "Enter your email address",
      password: passwordProblem(v.password),
      societyId: v.societyId ? undefined : "Choose your society",
      home: v.home.trim() ? undefined : "Enter your flat, for example B-402",
      contact: /^\+?[0-9 -]{7,18}$/.test(v.contact.trim()) ? undefined : "Enter a phone number for the collector",
    }),
    (v) => signUp({ name: v.name.trim(), email: v.email.trim(), password: v.password, societyId: Number(v.societyId), home: v.home.trim(), contact: v.contact.trim() }),
    () => navigation.reset({ routes: [{ name: "Tabs" }] }),
  );
  return (
    <AuthScreenBody title="Create account" text="Get a place on your society's pickup days, and repeat a pickup without booking again." problem={form.problem} action="Create account" busy={form.busy} onSubmit={form.submit} other="I already have an account" onOther={() => navigation.replace("SignIn")}>
      <Field label="Name" value={form.values.name} onChangeText={form.change("name")} error={form.errors.name} maxLength={60} autoCapitalize="words" autoComplete="name" textContentType="name" />
      <Field label="Phone" value={form.values.contact} onChangeText={form.change("contact")} error={form.errors.contact} maxLength={19} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" hint="So the collector can call you." />
      <View accessibilityRole="radiogroup">
        <Txt variant="label">Society</Txt>
        {societies.data?.map((x) => <ChoiceRow key={x.id} title={x.name} detail={x.area} selected={form.values.societyId === String(x.id)} onPress={() => form.change("societyId")(String(x.id))} />) ??
          (societies.error ? <FieldError>{messageOf(societies.error)}</FieldError> : <SkeletonRows count={3} />)}
        {form.errors.societyId ? <FieldError>{form.errors.societyId}</FieldError> : null}
      </View>
      <Field label="Flat" value={form.values.home} onChangeText={form.change("home")} error={form.errors.home} maxLength={40} placeholder="B-402" autoCapitalize="characters" />
      <Field label="Email" value={form.values.email} onChangeText={form.change("email")} error={form.errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" />
      <PasswordField label="Password" value={form.values.password} onChangeText={form.change("password")} error={form.errors.password} hint="At least 8 characters, with a letter and a number." autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={form.submit} />
    </AuthScreenBody>
  );
}
