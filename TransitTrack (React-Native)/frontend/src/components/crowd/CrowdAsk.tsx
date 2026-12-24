import { View } from "react-native";

import { useCrowdAnswer } from "../../hooks/useCrowdAnswer";
import { messageOf } from "../../services/ApiError";
import { radius, space, TOUCH } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { FieldError } from "../common/Field";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { CROWD_LEVELS, crowdLabel } from "./crowdText";
import { People } from "./People";

/** One tap tells everyone waiting further along how full the bus is. */
export function CrowdAsk({ routeId }: { routeId: number }) {
  const s = useStyles();
  const answer = useCrowdAnswer(routeId);
  const said = answer.isError ? undefined : answer.variables;
  return (
    <View style={s.box}>
      <Txt variant="heading">On this bus? How full is it?</Txt>
      <View style={s.row} accessibilityRole="radiogroup">
        {CROWD_LEVELS.map((level) => {
          const chosen = said === level;
          return (
            <Press key={level} onPress={() => answer.mutate(level)} disabled={answer.isPending} accessibilityRole="radio" accessibilityState={{ checked: chosen }} accessibilityLabel={crowdLabel[level]} style={[s.choice, chosen && s.chosen]}>
              <People level={level} tone={chosen ? "background" : "text"} size={24} />
              <Txt variant="label" tone={chosen ? "background" : "text"} maxFontSizeMultiplier={1.3} numberOfLines={2} style={s.label}>{crowdLabel[level]}</Txt>
            </Press>
          );
        })}
      </View>
      {answer.error ? <FieldError>{messageOf(answer.error)}</FieldError> : null}
      {answer.isSuccess ? <Txt variant="small" tone="muted" accessibilityLiveRegion="polite">Thank you. People waiting for this bus can see it.</Txt> : null}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  box: { gap: space.m },
  row: { flexDirection: "row", gap: space.s },
  choice: { flex: 1, minHeight: TOUCH + 28, alignItems: "center", justifyContent: "center", gap: space.xs, borderRadius: radius.card, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, overflow: "hidden", paddingHorizontal: space.xs },
  label: { textAlign: "center" },
  chosen: { backgroundColor: c.text, borderColor: c.text },
}));
