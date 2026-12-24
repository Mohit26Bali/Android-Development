import { useHeaderHeight } from "@react-navigation/elements";
import { useState } from "react";
import { KeyboardAvoidingView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "../components/common/Button";
import { Chip } from "../components/common/Chip";
import { Field, FieldError } from "../components/common/Field";
import { RouteBadge } from "../components/common/RouteBadge";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { Txt } from "../components/common/Txt";
import { IssueTiles } from "../components/report/IssueTiles";
import { StopChoice } from "../components/report/StopChoice";
import { useRoute, useRouteStops } from "../hooks/queries";
import { useLeaveReport } from "../hooks/useLeaveReport";
import { useReportForm, type SentReport } from "../hooks/useReportForm";
import { DESCRIPTION_MAX } from "../models/report";
import type { ScreenProps } from "../navigation/types";
import { space, NO_ROUTE } from "../theme/tokens";
import { createStyles } from "../theme/useTheme";

const DELAYS = [5, 10, 15, 20, 30];

export function ReportIssueScreen({ route: { params } }: ScreenProps<"ReportIssue">) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const [sent, setSent] = useState<SentReport | null>(null);
  const form = useReportForm(params ?? {}, setSent);
  const [choosing, setChoosing] = useState(!params?.routeId || !params.stopId);
  const route = useRoute(form.routeId);
  const stops = useRouteStops(form.routeId);
  const stop = stops.data?.find((x) => x.stopId === form.stopId);

  useLeaveReport(form.dirty, sent);

  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={s.fill}>
      <Screen bottomInset={false}>
        <Section title="What went wrong?">
          {form.errors.issueType ? <FieldError>{form.errors.issueType}</FieldError> : null}
          <IssueTiles selected={form.issueType} onSelect={form.chooseIssue} />
        </Section>

        {form.issueType === "DELAY" ? (
          <Section title="How late, about?">
            <View style={s.chips}>
              {DELAYS.map((m) => (
                <Chip key={m} label={`${m} min`} selected={form.delayMinutes === m} onPress={() => form.setDelayMinutes(form.delayMinutes === m ? null : m)} />
              ))}
            </View>
            <Txt variant="small" tone="muted">Optional. It corrects the times other riders see.</Txt>
          </Section>
        ) : null}

        {choosing ? (
          <StopChoice routeId={form.routeId} stopId={form.stopId} onRoute={form.chooseRoute} onStop={form.chooseStop} errors={form.errors} />
        ) : (
          <Section title="Where?">
            <View style={s.where}>
              {route.data ? <RouteBadge number={route.data.routeNumber} color={route.data.color} /> : null}
              <Txt variant="strong" style={s.fill}>{stop?.name ?? " "}</Txt>
              <Button kind="secondary" label="Change" onPress={() => setChoosing(true)} />
            </View>
            {form.errors.stopId ? <FieldError>{form.errors.stopId}</FieldError> : null}
          </Section>
        )}

        <Field
          label="What happened?"
          value={form.description}
          onChangeText={form.changeDescription}
          error={form.errors.description}
          hint={`${form.description.length} of ${DESCRIPTION_MAX} characters. Please do not include names.`}
          maxLength={DESCRIPTION_MAX}
          multiline
        />
      </Screen>
      <View style={[s.footer, { paddingBottom: insets.bottom + space.m }]}>
        {form.problem ? <FieldError>{form.problem}</FieldError> : null}
        <Button
          label="Send report"
          busy={form.sending}
          onPress={() => form.submit({ routeNumber: route.data?.routeNumber ?? "", routeColor: route.data?.color ?? NO_ROUTE, stopName: stop?.name ?? "" })}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const useStyles = createStyles((c) => ({
  fill: { flex: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.s, paddingVertical: space.s },
  where: { flexDirection: "row", alignItems: "center", gap: space.m },
  footer: { paddingHorizontal: space.screen, paddingTop: space.m, gap: space.s, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.background },
}));
