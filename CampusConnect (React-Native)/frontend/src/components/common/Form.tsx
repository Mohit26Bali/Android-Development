import { useHeaderHeight } from "@react-navigation/elements";
import type { ReactNode } from "react";
import { KeyboardAvoidingView } from "react-native";

import { useKeyboardOpen } from "../../hooks/useKeyboardOpen";
import { messageOf } from "../../services/ApiError";
import type { Errors } from "../../utils/person";
import { Button } from "./Button";
import { FieldError } from "./Field";
import { Footer } from "./Footer";
import { Screen } from "./Screen";

interface Props {
  children: ReactNode;
  action: string;
  busy: boolean;
  problem: Error | null;
  errors: Errors;
  onSubmit: () => void;
}

/** A form whose button stays above the keyboard, with the first problem next to it: the field itself may be out of sight. */
export function Form({ children, action, busy, problem, errors, onSubmit }: Props) {
  const headerHeight = useHeaderHeight();
  const typing = useKeyboardOpen();
  const message = Object.values(errors).find(Boolean) ?? (problem ? messageOf(problem) : undefined);
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={{ flex: 1 }}>
      <Screen>{children}</Screen>
      <Footer inset={!typing}>
        {message ? <FieldError>{message}</FieldError> : null}
        <Button label={action} busy={busy} onPress={onSubmit} />
      </Footer>
    </KeyboardAvoidingView>
  );
}
