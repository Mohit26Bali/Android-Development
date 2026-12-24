import { ScrollView } from "react-native";

import type { Category, CategoryCode } from "../../models/item";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { haptic } from "../../utils/haptics";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { Shape } from "../shape/Shape";

interface Props {
  categories: Category[];
  value: CategoryCode | undefined;
  onChange: (code: CategoryCode | undefined) => void;
}

/** The kinds of things as small shapes. Pressing the chosen one again shows everything. */
export function CategoryStrip({ categories, value, onChange }: Props) {
  const s = useStyles();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.strip} contentContainerStyle={s.content}>
      {categories.map(({ code, name }) => {
        const chosen = code === value;
        return (
          <Press
            key={code}
            accessibilityLabel={name}
            accessibilityRole="togglebutton"
            accessibilityState={{ checked: chosen }}
            style={[s.item, chosen && s.chosen]}
            onPress={() => {
              haptic.choose();
              onChange(chosen ? undefined : code);
            }}
          >
            <Shape category={code} state="found" size={28} tone={chosen ? "background" : "text"} />
            <Txt variant="small" tone={chosen ? "background" : "text"} maxFontSizeMultiplier={1.3}>{name}</Txt>
          </Press>
        );
      })}
    </ScrollView>
  );
}

const useStyles = createStyles((c) => ({
  strip: { marginHorizontal: -space.screen, flexGrow: 0 },
  content: { paddingHorizontal: space.screen, gap: space.s },
  item: { minWidth: 76, paddingHorizontal: space.m, paddingVertical: space.s, gap: space.xs, alignItems: "center", borderRadius: radius.control, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, overflow: "hidden" },
  chosen: { backgroundColor: c.text, borderColor: c.text },
}));
