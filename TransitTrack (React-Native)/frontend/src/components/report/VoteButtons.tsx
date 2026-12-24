import { View } from "react-native";

import { useVote } from "../../hooks/useVote";
import type { Report } from "../../models/report";
import { messageOf } from "../../services/ApiError";
import { radius, space, TOUCH } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { FieldError } from "../common/Field";
import { Icon, type IconName } from "../common/Icon";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";

/** Riders keep an alert alive or end it, so it disappears when the problem does. */
export function VoteButtons({ report }: { report: Report }) {
  const s = useStyles();
  const { mine, vote, busy, error } = useVote(report);
  const button = (value: boolean, label: string, icon: IconName, count: number) => {
    const chosen = mine === value;
    return (
      <Press
        onPress={() => vote(value)}
        disabled={busy || chosen}
        accessibilityState={{ selected: chosen }}
        accessibilityLabel={`${label}, ${count} ${count === 1 ? "rider" : "riders"}`}
        style={[s.button, chosen && s.chosen]}
      >
        <Icon name={icon} size={20} tone={chosen ? "background" : "text"} />
        <Txt variant="label" tone={chosen ? "background" : "text"} maxFontSizeMultiplier={1.4}>{label}</Txt>
        {count > 0 ? <Txt variant="label" tone={chosen ? "background" : "muted"}>{count}</Txt> : null}
      </Press>
    );
  };
  return (
    <View style={s.box}>
      <View style={s.row}>
        {button(true, "Still true", "thumb-up-outline", report.stillTrueVotes)}
        {button(false, "It is over", "check", report.noLongerVotes)}
      </View>
      {error ? <FieldError>{messageOf(error)}</FieldError> : null}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  box: { gap: space.xs },
  row: { flexDirection: "row", gap: space.s },
  button: { flex: 1, minHeight: TOUCH, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", borderRadius: radius.control, backgroundColor: c.background, borderWidth: 1, borderColor: c.border, overflow: "hidden", paddingHorizontal: space.s },
  chosen: { backgroundColor: c.text, borderColor: c.text },
}));
