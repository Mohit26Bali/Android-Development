import { useState } from "react";
import { Share, View } from "react-native";

import { MIN_LAYER } from "../components/bale/layers";
import { Scale } from "../components/bale/Scale";
import { MonthBars } from "../components/report/MonthBars";
import { Button } from "../components/common/Button";
import { Footer } from "../components/common/Footer";
import { IconButton } from "../components/common/IconButton";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { ErrorState, OfflineBanner, Skeleton } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { useReport } from "../hooks/queries";
import type { MonthReport } from "../models/society";
import { messageOf } from "../services/ApiError";
import { space } from "../theme/tokens";
import { kg, num } from "../utils/amount";
import { addMonths, monthName, thisMonth } from "../utils/date";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const asText = (r: MonthReport) =>
  [
    `${r.society.name}: recyclables in ${monthName(r.month)}`,
    "",
    ...r.materials.map((m) => `${m.name}: ${kg(m.kg)}`),
    `Total weighed: ${kg(r.totalKg)}`,
    "",
    `${plural(r.pickups, "pickup", "pickups")} from ${plural(r.homesTakingPart, "home", "homes")} (of ${r.society.homes})`,
    ...(r.notWeighed > 0 ? [`${plural(r.notWeighed, "pickup was", "pickups were")} not weighed and ${r.notWeighed === 1 ? "is" : "are"} not in the total`] : []),
    "",
    "Recyclables collected through GreenCollect only. Not an official filing.",
  ].join("\n");

/** The month's pickups pressed into one bale. Weighed kilos only. */
export function ReportScreen() {
  const [month, setMonth] = useState(thisMonth());
  const { data: r, error, refetch } = useReport(month);
  return (
    <View style={{ flex: 1 }}>
      <Screen onRefresh={refetch} bottomInset={false}>
        <View style={{ flexDirection: "row", alignItems: "center", marginHorizontal: -space.m }}>
          <IconButton icon="chevron-left" label="Month before" onPress={() => setMonth(addMonths(month, -1))} />
          <Txt variant="title" style={{ flex: 1, textAlign: "center" }} accessibilityLiveRegion="polite">{monthName(month)}</Txt>
          {month < thisMonth() ? <IconButton icon="chevron-right" label="Month after" onPress={() => setMonth(addMonths(month, 1))} /> : <View style={{ width: 48 }} />}
        </View>
        {!r ? (error ? <ErrorState message={messageOf(error)} onRetry={() => void refetch()} /> : <Skeleton height={320} />) : (
          <>
            {error ? <OfflineBanner /> : null}
            <Scale
              layers={r.materials.map((m) => ({ code: m.code, name: m.name, color: m.color, amount: m.kg, value: num(m.kg) }))}
              weighed
              height={Math.max(230, r.materials.length * (MIN_LAYER + 8))}
              unit="kg"
              reading={num(r.totalKg)}
              caption="Weighed this month"
              empty={<Txt tone="muted" style={{ textAlign: "center", paddingVertical: space.xxl }}>Nothing was weighed in this month</Txt>}
            />
            <View style={{ gap: space.xs }}>
              <Txt variant="heading">{plural(r.homesTakingPart, "home", "homes")} of {r.society.homes} took part</Txt>
              <Txt tone="muted">{plural(r.pickups, "pickup", "pickups")}{r.notWeighed > 0 ? `. ${r.notWeighed} not weighed, so not in the total` : ", all weighed"}.</Txt>
            </View>
            <Section title="Kilos per month"><MonthBars months={r.recentMonths} selected={month} onSelect={setMonth} /></Section>
            <Txt variant="small" tone="muted">Covers recyclables collected through this app only. It can help with your society's records, but it is not an official filing.</Txt>
          </>
        )}
      </Screen>
      <Footer inset={false}><Button icon="share-variant" label="Share this report" disabled={!r} onPress={() => r && void Share.share({ message: asText(r) }).catch(() => {})} /></Footer>
    </View>
  );
}
