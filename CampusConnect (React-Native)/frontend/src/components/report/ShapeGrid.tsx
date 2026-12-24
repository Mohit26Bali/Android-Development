import { View } from "react-native";

import type { Category, CategoryCode, ReportType } from "../../models/item";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { haptic } from "../../utils/haptics";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { Shape } from "../shape/Shape";

interface Props {
  categories: Category[];
  type: ReportType;
  value: CategoryCode | undefined;
  onChange: (code: CategoryCode) => void;
}

/** Choose the kind of thing by its shape: an outline when it was lost, solid when it was found. */
export function ShapeGrid({ categories, type, value, onChange }: Props) {
  const s = useStyles();
  return (
    <View style={s.grid} accessibilityRole="radiogroup">
      {categories.map(({ code, name }) => {
        const chosen = code === value;
        return (
          <Press
            key={code}
            accessibilityLabel={name}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            style={[s.cell, chosen && s.chosen]}
            onPress={() => {
              haptic.choose();
              onChange(code);
            }}
          >
            <Shape category={code} state={type === "LOST" ? "lost" : "found"} size={52} tone={chosen ? "background" : "text"} />
            <Txt variant="small" tone={chosen ? "background" : "text"} maxFontSizeMultiplier={1.3} style={s.name}>{name}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.s },
  cell: { width: "31%", flexGrow: 1, minHeight: 100, padding: space.s, gap: space.xs, alignItems: "center", justifyContent: "center", borderRadius: radius.control, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, overflow: "hidden" },
  chosen: { backgroundColor: c.text, borderColor: c.text },
  name: { textAlign: "center" },
}));
