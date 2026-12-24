import { View } from "react-native";

import type { Person } from "../../models/registration";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { reach } from "../../utils/person";
import { IconButton } from "../common/IconButton";
import { Txt } from "../common/Txt";

export function PersonRow({ person: p, place }: { person: Person; place: number }) {
  const s = useStyles();
  const mail = p.contact.includes("@");
  return (
    <View style={s.row}>
      <Txt variant="label" tone="muted" style={s.place}>{place}</Txt>
      <View style={{ flex: 1 }}>
        <Txt variant="strong">{p.participantName}</Txt>
        <Txt variant="small" tone="muted">{p.registrationReference}</Txt>
        <Txt variant="small" tone="muted">{p.contact}</Txt>
        {p.note ? <Txt variant="small">{p.note}</Txt> : null}
      </View>
      <IconButton icon={mail ? "email-outline" : "phone-outline"} label={`${mail ? "Write to" : "Call"} ${p.participantName}`} onPress={() => reach(p.contact)} />
    </View>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", alignItems: "center", gap: space.m, paddingVertical: space.m, borderTopWidth: 1, borderTopColor: c.border },
  place: { width: 30 },
}));
