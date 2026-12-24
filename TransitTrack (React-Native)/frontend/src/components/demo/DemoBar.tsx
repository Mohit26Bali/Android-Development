import { useMutation, useQueryClient } from "@tanstack/react-query";
import { View } from "react-native";

import type { RouteLive } from "../../models/live";
import { messageOf } from "../../services/ApiError";
import { demo, type DemoAction } from "../../services/demo";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Button } from "../common/Button";
import { FieldError } from "../common/Field";
import { Txt } from "../common/Txt";

/** Remote control for the pretend bus. Sits below the line, so its effect can be watched while pressing. */
export function DemoBar({ routeId, live }: { routeId: number; live: RouteLive | undefined }) {
  const s = useStyles();
  const client = useQueryClient();
  const run = useMutation({
    mutationFn: (name: DemoAction) => demo[name](routeId),
    onSuccess: (next) => client.setQueryData(["live", routeId], next),
  });
  const sim = live?.simulation;
  return (
    <View style={s.bar}>
      <Txt variant="small" tone="muted">
        {sim ? `Demo: ${sim.speed}x speed, route time ${live.routeTime}` : "Demo: no simulated bus on this route"}
      </Txt>
      <View style={s.buttons}>
        {sim ? (
          <>
            <Button grow label={sim.signalLost ? "Restore signal" : "Cut signal"} onPress={() => run.mutate(sim.signalLost ? "restoreSignal" : "loseSignal")} />
            <Button grow kind="secondary" label="Remove bus" onPress={() => run.mutate("stop")} />
          </>
        ) : (
          <Button grow icon="bus" label="Start a simulated bus" busy={run.isPending} onPress={() => run.mutate("start")} />
        )}
      </View>
      {run.error ? <FieldError>{messageOf(run.error)}</FieldError> : null}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  bar: { gap: space.s, paddingTop: space.m, borderTopWidth: 1, borderTopColor: c.border },
  buttons: { flexDirection: "row", gap: space.s },
}));
