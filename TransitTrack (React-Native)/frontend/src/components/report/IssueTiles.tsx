import { View } from "react-native";

import { issueText, type IssueType } from "../../models/report";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { haptic } from "../../utils/haptics";
import { Icon } from "../common/Icon";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { issueIcon } from "./issueIcons";

const TYPES = Object.keys(issueText) as IssueType[];

/** Four big targets: this is used with one hand on a moving bus. */
export function IssueTiles({ selected, onSelect }: { selected: IssueType | undefined; onSelect: (t: IssueType) => void }) {
  const s = useStyles();
  return (
    <View style={s.grid} accessibilityRole="radiogroup">
      {TYPES.map((t) => {
        const chosen = t === selected;
        const { label, hint } = issueText[t];
        return (
          <Press
            key={t}
            onPress={() => {
              haptic.choose();
              onSelect(t);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            accessibilityLabel={`${label}. ${hint}`}
            style={[s.tile, chosen && s.chosen]}
          >
            <Icon name={issueIcon[t]} size={32} tone={chosen ? "background" : "alert"} />
            <Txt variant="heading" tone={chosen ? "background" : "text"}>{label}</Txt>
            <Txt variant="small" tone={chosen ? "background" : "muted"}>{hint}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.m, paddingTop: space.s },
  tile: { flexBasis: "45%", flexGrow: 1, minHeight: 132, padding: space.m, gap: 2, borderRadius: radius.card, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
  chosen: { backgroundColor: c.text, borderColor: c.text },
}));
