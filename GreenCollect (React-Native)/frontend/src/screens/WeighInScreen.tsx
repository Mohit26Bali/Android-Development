import { ScrollView, View } from "react-native";

import { Button } from "../components/common/Button";
import { Chip } from "../components/common/Chip";
import { FieldError } from "../components/common/Field";
import { Footer } from "../components/common/Footer";
import { Press } from "../components/common/Press";
import { Screen } from "../components/common/Screen";
import { ErrorState, Skeleton } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { Keypad } from "../components/weigh/Keypad";
import { useCategories, usePickups, useStops } from "../hooks/queries";
import { useWeighForm } from "../hooks/useWeighForm";
import type { Category, Pickup } from "../models/pickup";
import type { ScreenProps } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { inkOn } from "../theme/color";
import { radius, space } from "../theme/tokens";
import { createStyles } from "../theme/useTheme";
import { estimate, kg } from "../utils/amount";

export function WeighInScreen(props: ScreenProps<"WeighIn">) {
  // From the saved lists, so it also opens without a connection
  const stops = useStops();
  const all = usePickups();
  const categories = useCategories();
  const pickup = [...(stops.data ?? []), ...(all.data ?? [])].find((p) => p.id === props.route.params.id);
  const error = stops.error ?? categories.error;
  if (!pickup || !categories.data) return error ? <ErrorState message={messageOf(error)} onRetry={() => void Promise.all([stops.refetch(), categories.refetch()])} /> : <Screen><Skeleton height={300} /></Screen>;
  return <WeighForm {...props} pickup={pickup} categories={categories.data} />;
}

function WeighForm({ navigation, pickup, categories }: ScreenProps<"WeighIn"> & { pickup: Pickup; categories: Category[] }) {
  const s = useStyles();
  const f = useWeighForm(pickup, categories, (how) => (how === "sent" ? navigation.popTo("PickupDetails", { id: pickup.id, justWeighed: true }) : navigation.popToTop()));
  const now = categories.find((c) => c.id === f.current)!;
  const ink = inkOn(now.color);
  const guess = pickup.items.find((i) => i.categoryId === f.current)?.quantity;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.page}>
        <View style={[s.display, { backgroundColor: now.color }]} accessible accessibilityLiveRegion="polite" accessibilityLabel={`${now.name}: ${f.typed[f.current] || 0} kilos`}>
          <Txt variant="heading" style={{ color: ink }}>{now.name}</Txt>
          <View style={s.reading}>
            <Txt variant="hero" style={{ color: ink, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>{f.typed[f.current] || "0"}</Txt>
            <Txt variant="title" style={{ color: ink }}>kg</Txt>
          </View>
          <Txt variant="small" style={{ color: ink }}>{guess ? `The resident said ${estimate(guess, pickup.quantityUnit)}` : "The resident gave no amount"}</Txt>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.strip} contentContainerStyle={s.materials}>
          {f.chosen.map((c) => (
            <Press key={c.id} onPress={() => f.setCurrent(c.id)} accessibilityState={{ selected: c.id === f.current }} accessibilityLabel={`${c.name}, ${f.typed[c.id] ? kg(Number(f.typed[c.id])) : "not weighed yet"}`} style={[s.material, c.id === f.current && s.current]}>
              <View style={[s.swatch, { backgroundColor: c.color }]} />
              <View>
                <Txt variant="label" maxFontSizeMultiplier={1.2}>{c.name}</Txt>
                <Txt variant="small" tone="muted" maxFontSizeMultiplier={1.2}>{f.typed[c.id] ? kg(Number(f.typed[c.id])) : "--"}</Txt>
              </View>
            </Press>
          ))}
          {f.others.map((c) => <Chip key={c.id} label={`+ ${c.name}`} selected={false} onPress={() => f.addMaterial(c.id)} />)}
        </ScrollView>
        <Keypad onKey={f.press} />
      </ScrollView>
      <Footer>
        {f.problem ? <FieldError>{f.problem}</FieldError> : null}
        {f.total > 0 && f.missing.length > 0 ? <Txt variant="small" tone="ageing">Not weighed, counts as not handed over: {f.missing.join(", ")}</Txt> : null}
        {f.next !== undefined && f.typed[f.current] ? <Button kind="secondary" icon="arrow-right" label={`Next: ${categories.find((c) => c.id === f.next)!.name}`} onPress={() => f.setCurrent(f.next!)} /> : null}
        <Button icon="check" label={f.total > 0 ? `Collected, ${kg(f.total)}` : "Type the first weight"} disabled={f.total === 0} busy={f.busy} onPress={() => void f.finish()} />
      </Footer>
    </View>
  );
}

const useStyles = createStyles((c) => ({
  page: { padding: space.screen, paddingTop: space.s, gap: space.l },
  display: { borderRadius: radius.card, padding: space.l },
  reading: { flexDirection: "row", alignItems: "baseline", gap: space.s },
  strip: { marginHorizontal: -space.screen, flexGrow: 0 },
  materials: { paddingHorizontal: space.screen, gap: space.s, alignItems: "center" },
  material: { flexDirection: "row", alignItems: "center", gap: space.s, height: 56, paddingHorizontal: space.m, borderRadius: radius.control, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  current: { borderColor: c.action, borderWidth: 3 },
  swatch: { width: 14, height: 32, borderRadius: 3 },
}));
