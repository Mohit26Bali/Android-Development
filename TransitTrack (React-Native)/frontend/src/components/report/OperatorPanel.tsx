import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";

import type { Report, ReportStatus } from "../../models/report";
import { messageOf } from "../../services/ApiError";
import { updateReportStatus } from "../../services/reports";
import { useSettings } from "../../state/settingsStore";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { haptic } from "../../utils/haptics";
import { Button } from "../common/Button";
import { Field, FieldError } from "../common/Field";
import { Txt } from "../common/Txt";

const action: Record<ReportStatus, string> = { OPEN: "Reopen", IN_REVIEW: "Start review", RESOLVED: "Mark resolved" };

/** The operator's controls. The server decides which step is allowed next. */
export function OperatorPanel({ report }: { report: Report }) {
  const s = useStyles();
  const client = useQueryClient();
  const demoTools = useSettings((x) => x.demoTools);
  const [note, setNote] = useState("");
  const change = useMutation({
    mutationFn: (status: ReportStatus) => updateReportStatus(report.id, status, note),
    onSuccess: (details) => {
      haptic.success();
      setNote("");
      client.setQueryData(["report", report.id], details);
      void client.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: () => {
      haptic.problem();
      // Someone else may have changed it: show the newest state next to the message
      void client.invalidateQueries({ queryKey: ["report", report.id] });
    },
  });

  if (report.nextStatuses.length === 0) return <Txt tone="muted">This report is closed. It can no longer be changed.</Txt>;
  return (
    <View style={s.panel}>
      <Field label="Note for the history (optional)" value={note} onChangeText={setNote} maxLength={300} multiline />
      {report.nextStatuses.map((next) => (
        <Button key={next} label={action[next]} busy={change.isPending} onPress={() => change.mutate(next)} />
      ))}
      {demoTools && report.status === "OPEN" ? (
        <Button label="Demo: try to skip the review" kind="secondary" disabled={change.isPending} onPress={() => change.mutate("RESOLVED")} />
      ) : null}
      {change.error ? <FieldError>{messageOf(change.error)}</FieldError> : null}
    </View>
  );
}

const useStyles = createStyles(() => ({ panel: { gap: space.m } }));
