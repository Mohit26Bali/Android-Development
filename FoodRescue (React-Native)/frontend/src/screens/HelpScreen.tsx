// Help: how FoodRescue works, food safety basics and common questions. Words only, nothing to load.
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Card } from "../components/common/Card";
import { FadeInView } from "../components/common/FadeInView";
import { HelpQuestionRow } from "../components/help/HelpQuestionRow";
import { brand, radius, spacing, theme, typography } from "../theme";
import { FOOD_SAFETY, HELP_DISCLAIMER, HOW_IT_WORKS, QUESTIONS } from "../utils/helpContent";

export function HelpScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}>
      <FadeInView index={0}>
        <Card>
          <Text style={styles.heading} accessibilityRole="header">
            How FoodRescue works
          </Text>
          {HOW_IT_WORKS.map((step, i) => (
            <View key={step.title} style={styles.step}>
              <View style={styles.number}>
                <Text style={styles.numberText}>{i + 1}</Text>
              </View>
              <View style={styles.stepText}>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.body}>{step.text}</Text>
              </View>
            </View>
          ))}
        </Card>
      </FadeInView>

      {FOOD_SAFETY.map((group, i) => (
        <FadeInView key={group.title} index={i + 1}>
          <Card>
            <Text style={styles.heading} accessibilityRole="header">
              Food safety: {group.title.toLowerCase()}
            </Text>
            {group.tips.map((tip) => (
              <View key={tip} style={styles.tip}>
                <View style={styles.dot} />
                <Text style={[styles.body, styles.tipText]}>{tip}</Text>
              </View>
            ))}
          </Card>
        </FadeInView>
      ))}

      <FadeInView index={3}>
        <Card>
          <Text style={styles.heading} accessibilityRole="header">
            Common questions
          </Text>
          <View>
            {QUESTIONS.map((item) => (
              <HelpQuestionRow key={item.question} item={item} />
            ))}
          </View>
        </Card>
      </FadeInView>

      <Text style={styles.disclaimer}>{HELP_DISCLAIMER}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: spacing.base, gap: spacing.base, paddingBottom: spacing.xl },
  heading: { fontSize: typography.fontSize.lg, fontWeight: typography.fontWeight.bold, color: brand.forestDark },
  step: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  number: { width: 28, height: 28, borderRadius: radius.pill, backgroundColor: brand.mint, alignItems: "center", justifyContent: "center" },
  numberText: { fontWeight: typography.fontWeight.bold, color: brand.forestDark },
  stepText: { flex: 1, gap: spacing.xxs },
  stepTitle: { fontSize: typography.fontSize.base, fontWeight: typography.fontWeight.semibold, color: theme.colors.textPrimary },
  body: { fontSize: typography.fontSize.base, lineHeight: typography.lineHeight.base, color: theme.colors.textSecondary },
  tip: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  tipText: { flex: 1 },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: theme.colors.primary, marginTop: spacing.sm },
  disclaimer: { textAlign: "center", fontSize: typography.fontSize.sm, color: theme.colors.textSecondary },
});
