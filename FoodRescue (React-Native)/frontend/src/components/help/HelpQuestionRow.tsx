// One question that opens to show its answer. Opening is animated unless the phone asks for less motion.
import { useState } from "react";
import { LayoutAnimation, StyleSheet, Text, View } from "react-native";

import { useReducedMotion } from "../../hooks/useReducedMotion";
import { spacing, theme, typography } from "../../theme";
import { HelpQuestion } from "../../utils/helpContent";
import { PressableScale } from "../common/PressableScale";

export function HelpQuestionRow({ item }: { item: HelpQuestion }) {
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();

  const toggle = () => {
    if (!reduced) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((o) => !o);
  };

  return (
    <View style={styles.row}>
      <PressableScale onPress={toggle} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={item.question} style={styles.head}>
        <Text style={styles.question}>{item.question}</Text>
        <Text style={styles.sign}>{open ? "−" : "+"}</Text>
      </PressableScale>
      {open ? <Text style={styles.answer}>{item.answer}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderTopWidth: 1, borderTopColor: theme.colors.border },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 48, paddingVertical: spacing.md },
  question: { flex: 1, fontSize: typography.fontSize.base, fontWeight: typography.fontWeight.semibold, color: theme.colors.textPrimary },
  sign: { fontSize: typography.fontSize.xl, color: theme.colors.primary, width: 24, textAlign: "center" },
  answer: { fontSize: typography.fontSize.base, lineHeight: typography.lineHeight.base, color: theme.colors.textSecondary, paddingBottom: spacing.md },
});
