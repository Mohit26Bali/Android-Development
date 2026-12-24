import { radius, space, TOUCH } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { haptic } from "../../utils/haptics";
import { Press } from "./Press";
import { Txt } from "./Txt";

/** One choice out of a few. */
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const s = useStyles();
  return (
    <Press
      onPress={() => {
        haptic.choose();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={[s.chip, selected && s.selected]}
    >
      <Txt variant="label" tone={selected ? "background" : "text"} maxFontSizeMultiplier={1.5}>
        {label}
      </Txt>
    </Press>
  );
}

const useStyles = createStyles((c) => ({
  chip: { minHeight: TOUCH, minWidth: TOUCH, paddingHorizontal: space.l, justifyContent: "center", alignItems: "center", borderRadius: radius.control, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, overflow: "hidden" },
  selected: { backgroundColor: c.action, borderColor: c.action },
}));
