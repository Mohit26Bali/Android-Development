// A short message box inside a screen: for form-level problems or notes.
//
//   <InlineMessage kind="error" message="This donation is no longer available." />
//   <InlineMessage kind="success" message="Saved." />
//
// For a message about one field, use the `error` option of TextField instead.
import { StyleSheet, Text, View } from "react-native";

import { radius, spacing, typography } from "../../theme";
import { getMessageColors, MessageKind } from "./messageStyles";

interface InlineMessageProps {
  message: string;
  kind?: MessageKind;
}

export function InlineMessage({ message, kind = "error" }: InlineMessageProps) {
  const colors = getMessageColors(kind);

  return (
    <View
      style={[styles.box, { backgroundColor: colors.background, borderLeftColor: colors.border }]}
      // "assertive" makes screen readers read an error straight away
      accessibilityRole={kind === "error" ? "alert" : undefined}
      accessibilityLiveRegion={kind === "error" ? "assertive" : "polite"}
    >
      <Text style={[styles.text, { color: colors.text }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: radius.md,
    borderLeftWidth: 4,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
  },
  text: {
    fontSize: typography.fontSize.md,
    lineHeight: typography.lineHeight.md,
    fontWeight: typography.fontWeight.medium,
  },
});
