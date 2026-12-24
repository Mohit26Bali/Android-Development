import { Field } from "../common/Field";

interface Props {
  name: string;
  contact: string;
  nameError?: string;
  contactError?: string;
  onName: (text: string) => void;
  onContact: (text: string) => void;
}

/** Who somebody without an account is. Only the desk sees it. */
export function GuestFields({ name, contact, nameError, contactError, onName, onContact }: Props) {
  return (
    <>
      <Field label="Your name" value={name} onChangeText={onName} error={nameError} maxLength={60} autoComplete="name" textContentType="name" autoCapitalize="words" />
      <Field label="Phone" value={contact} onChangeText={onContact} error={contactError} maxLength={19} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" hint="Only the desk sees this, so it can call you." />
    </>
  );
}
