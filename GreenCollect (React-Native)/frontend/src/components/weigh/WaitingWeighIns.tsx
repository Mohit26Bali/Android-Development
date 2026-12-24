import { View } from "react-native";

import { useSession } from "../../state/sessionStore";
import { useWeighQueue } from "../../state/weighStore";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { kg } from "../../utils/amount";
import { Button } from "../common/Button";
import { Icon } from "../common/Icon";
import { Txt } from "../common/Txt";

/** Weigh-ins that are still only on this phone. */
export function WaitingWeighIns() {
  const s = useStyles();
  const me = useSession((x) => x.user?.id);
  const { queue, remove } = useWeighQueue();
  const mine = queue.filter((q) => q.userId === me);
  if (mine.length === 0) return null;
  return (
    <View style={{ gap: space.s }}>
      {mine.map((q) => (
        <View key={q.pickupId} style={[s.box, q.problem !== null && s.problem]} accessibilityRole="alert">
          <Icon name={q.problem ? "alert-circle-outline" : "cloud-upload-outline"} tone={q.problem ? "alert" : "ageing"} />
          <View style={s.text}>
            <Txt variant="strong">{q.name}, {kg(q.totalKg)}</Txt>
            <Txt variant="small">{q.problem ? `Not saved: ${q.problem}` : "Saved on this phone. Sent as soon as there is a connection."}</Txt>
            {q.problem ? <Button kind="secondary" label="Remove" onPress={() => remove(q.pickupId)} /> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  box: { flexDirection: "row", gap: space.m, padding: space.m, borderRadius: radius.control, borderWidth: 1, borderColor: c.ageing },
  problem: { borderColor: c.alert },
  text: { flex: 1, gap: space.xs },
}));
