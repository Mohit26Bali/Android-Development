import { View } from "react-native";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";

import type { Category } from "../../models/pickup";
import { inkOn } from "../../theme/color";
import { radius, space } from "../../theme/tokens";
import { Icon } from "../common/Icon";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { materialIcon } from "./icons";

/** A material as one wide layer. Opens to show what belongs in it and how to prepare it. */
export function MaterialBand({ category: c, open, onToggle, onBook }: { category: Category; open: boolean; onToggle: () => void; onBook?: () => void }) {
  const ink = inkOn(c.color);
  const ripple = { color: ink + "22" };
  return (
    <Animated.View layout={LinearTransition.duration(200)} style={{ backgroundColor: c.color, borderRadius: radius.card, overflow: "hidden" }}>
      <Press onPress={onToggle} android_ripple={ripple} accessibilityState={{ expanded: open }} accessibilityLabel={`${c.name}. ${c.description}`} style={{ flexDirection: "row", alignItems: "center", gap: space.m, padding: space.l, minHeight: 84 }}>
        <Icon name={materialIcon(c.code)} size={30} color={ink} />
        <View style={{ flex: 1 }}>
          <Txt variant="title" style={{ color: ink }}>{c.name}</Txt>
          <Txt variant="small" style={{ color: ink }}>{c.description}</Txt>
        </View>
        <Icon name={open ? "chevron-up" : "chevron-down"} color={ink} />
      </Press>
      {open ? (
        <Animated.View entering={FadeIn.duration(180)} style={{ paddingHorizontal: space.l, paddingBottom: space.l, gap: space.m }}>
          <Txt style={{ color: ink }}>{c.examples}</Txt>
          <Txt variant="strong" style={{ color: ink }}>{c.handling}</Txt>
          {onBook ? (
            <Press onPress={onBook} android_ripple={ripple} accessibilityLabel={`Book a pickup for ${c.name}`} style={{ minHeight: 48, borderRadius: radius.control, borderWidth: 2, borderColor: ink, alignItems: "center", justifyContent: "center" }}>
              <Txt variant="strong" style={{ color: ink }}>Give away {c.name.toLowerCase()}</Txt>
            </Press>
          ) : null}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}
