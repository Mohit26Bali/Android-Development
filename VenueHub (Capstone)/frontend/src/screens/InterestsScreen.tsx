/**
 * InterestsScreen.tsx: sign-up step 3 of 3, what will you use VenueHub for? (layout only).
 *
 * Layer:   screen
 * Uses:    hooks/useInterestsStep (the choices and saving), utils/usageOptions (the six choices),
 *          components (OptionCard, StepIndicator, Button, TextLink...)
 * Used by: app/(onboarding)/interests.tsx, the route "/interests"
 * Why:     any number of the six cards can be on, or none: "Skip for now" is always allowed, because this
 *          question only personalises the app and must never block anyone. Saving finishes sign-up, and
 *          navigation then opens the main screens by itself.
 */
import { StyleSheet, Text, View } from "react-native";

import { OptionCard } from "@/components/auth/OptionCard";
import { Button } from "@/components/common/Button";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { StatusBanner } from "@/components/common/StatusBanner";
import { StepIndicator } from "@/components/common/StepIndicator";
import { TextLink } from "@/components/common/TextLink";
import { useInterestsStep } from "@/hooks/useInterestsStep";
import { colors, space, type } from "@/theme";
import { USAGE_OPTIONS } from "@/utils/usageOptions";

export function InterestsScreen() {
  const step = useInterestsStep();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <StepIndicator current={3} />
        <Text style={styles.title}>What will you use VenueHub for?</Text>
        <Text style={styles.subtitle}>Choose any that fit. We use it to show the right places first.</Text>
      </View>

      <View style={styles.list}>
        {USAGE_OPTIONS.map((option) => (
          <OptionCard
            key={option.type}
            title={option.title}
            hint={option.hint}
            selected={step.selected.includes(option.type)}
            onPress={() => step.toggle(option.type)}
          />
        ))}
      </View>

      {step.formError ? <StatusBanner tone="danger" message={step.formError} /> : null}

      <Button label="Finish" onPress={step.finish} loading={step.submitting} disabled={step.selected.length === 0} />
      <TextLink label="Skip for now" onPress={step.skip} disabled={step.submitting} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { gap: space[2], marginTop: space[4], marginBottom: space[2] },
  title: { ...type.display, color: colors.text, marginTop: space[3] },
  subtitle: { ...type.body, color: colors.textMuted },
  list: { gap: space[3] },
});
