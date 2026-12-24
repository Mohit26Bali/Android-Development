import { View } from "react-native";

import { useSession } from "../../state/sessionStore";
import { space } from "../../theme/tokens";
import { Txt } from "./Txt";

/** Without an account, the reference is the only way back. */
export function Reference({ value }: { value: string }) {
  if (useSession((s) => s.token)) return null;
  return (
    <View style={{ gap: space.xs }}>
      <Txt variant="label" tone="muted">Your reference</Txt>
      <Txt variant="number" selectable>{value}</Txt>
      <Txt tone="muted">Saved on this phone. Write it down to look this up on another one.</Txt>
    </View>
  );
}
