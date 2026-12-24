import { useHeaderHeight } from "@react-navigation/elements";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, View } from "react-native";

import { space } from "../../theme/tokens";
import { Button } from "../common/Button";
import { FieldError } from "../common/Field";
import { Screen } from "../common/Screen";
import { Txt } from "../common/Txt";

interface Props {
  title: string;
  text: string;
  children: ReactNode;
  problem: string | null;
  action: string;
  busy: boolean;
  onSubmit: () => void;
  other: string;
  onOther: () => void;
}

/** The shared shape of the sign-in and sign-up pages. */
export function AuthScreenBody({ title, text, children, problem, action, busy, onSubmit, other, onOther }: Props) {
  const headerHeight = useHeaderHeight();
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={{ flex: 1 }}>
      <Screen>
        <View style={{ gap: space.s }}>
          <Txt variant="number" accessibilityRole="header">{title}</Txt>
          <Txt tone="muted">{text}</Txt>
        </View>
        <View style={{ gap: space.l }}>{children}</View>
        <View style={{ gap: space.s }}>
          {problem ? <FieldError>{problem}</FieldError> : null}
          <Button label={action} busy={busy} onPress={onSubmit} />
          <Button kind="secondary" label={other} onPress={onOther} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
