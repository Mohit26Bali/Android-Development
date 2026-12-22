import { Pressable, StyleSheet, View } from "react-native";

import type { AnalyticsPeriod } from "../types/analytics";
import { PRIMARY, PRIMARY_LIGHT, TEXT_MUTED } from "../utils/chartColors";
import { useMemo } from "react";
import { Text } from "../../../components/themed";
import { useTheme, type Theme } from "../../../theme";

// The three buttons under a chart's title: Daily | Weekly | Monthly.
// The screen owns the choice (it keeps `value` and changes it in `onChange`);
// this component only draws the buttons and reports taps.
type Props = {
  value: AnalyticsPeriod;
  onChange: (period: AnalyticsPeriod) => void;
};

const OPTIONS: { value: AnalyticsPeriod; label: string }[] = [
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
];

export default function PeriodSelector({ value, onChange }: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  return (
    <View style={styles.row} accessibilityRole="tablist">
      {OPTIONS.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={[styles.option, selected && styles.optionSelected]}
            onPress={() => onChange(option.value)}
          >
            <Text style={[styles.text, selected && styles.textSelected]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      backgroundColor: PRIMARY_LIGHT,
      borderRadius: 10,
      padding: 3,
    },
    // flex: 1 makes the three buttons share the width equally on any screen size
    option: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 8,
      alignItems: "center",
    },
    optionSelected: {
      backgroundColor: PRIMARY,
    },
    text: {
      fontSize: 14,
      fontWeight: "600",
      color: TEXT_MUTED,
    },
    textSelected: {
      color: "#ffffff",
    },
  });
