import { useHeaderHeight } from "@react-navigation/elements";
import { KeyboardAvoidingView, View } from "react-native";

import { Scale } from "../components/bale/Scale";
import { Button } from "../components/common/Button";
import { Chip } from "../components/common/Chip";
import { Field, FieldError } from "../components/common/Field";
import { Footer } from "../components/common/Footer";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { ErrorState, SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { MaterialTile } from "../components/material/MaterialTile";
import { DateStrip } from "../components/pickup/DateStrip";
import { PinChoice } from "../components/pickup/PinChoice";
import { useCategories, usePickupDays } from "../hooks/queries";
import { useBookForm } from "../hooks/useBookForm";
import { useKeyboardOpen } from "../hooks/useKeyboardOpen";
import type { Category, Repeat } from "../models/pickup";
import type { ScreenProps } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { space } from "../theme/tokens";
import { num } from "../utils/amount";
import { dateInText } from "../utils/date";

const repeats: [Repeat, string][] = [["NONE", "Once"], ["WEEKLY", "Every week"], ["FORTNIGHTLY", "Every 2 weeks"], ["MONTHLY", "Every month"]];

export function BookScreen(props: ScreenProps<"Book">) {
  const { data, error, refetch } = useCategories();
  if (!data) return error ? <ErrorState message={messageOf(error)} onRetry={() => void refetch()} /> : <Screen><SkeletonRows /></Screen>;
  return <BookForm {...props} categories={data} />;
}

/** One screen: the bale stays in sight at the top while it is filled below. */
function BookForm({ navigation, route, categories }: ScreenProps<"Book"> & { categories: Category[] }) {
  const headerHeight = useHeaderHeight();
  const typing = useKeyboardOpen();
  const days = usePickupDays().data ?? [];
  const f = useBookForm(categories, route.params?.categoryId, (booked) => navigation.replace("Booked", { booked }));
  const firstError = Object.values(f.errors).find(Boolean); // the field itself may be out of sight
  const day = days.find((d) => d.date === f.date);
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={headerHeight} style={{ flex: 1 }}>
      {typing ? null : (
        <View style={{ paddingHorizontal: space.screen, paddingBottom: space.m }}>
          <Scale
            layers={f.layers}
            weighed={false}
            height={Math.min(180, 34 * f.layers.length + 9 * Math.sqrt(f.total) * f.layers.length)}
            reading={num(f.total)}
            unit={f.unit === "KG" ? "kg" : f.total === 1 ? "bag" : "bags"}
            caption="Your estimate"
            empty={<Txt tone="muted" style={{ textAlign: "center", paddingVertical: space.m }}>The scale is empty</Txt>}
          />
        </View>
      )}
      <Screen>
        <Section title="What do you have?">
          <View style={{ gap: space.m, paddingTop: space.s }}>
            <View style={{ flexDirection: "row", gap: space.s }} accessibilityRole="radiogroup">
              <Chip label="In bags" selected={f.unit === "BAGS"} onPress={() => f.setUnit("BAGS")} />
              <Chip label="In kilos" selected={f.unit === "KG"} onPress={() => f.setUnit("KG")} />
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.s }}>
              {categories.map((c) => <MaterialTile key={c.id} category={c} amount={f.amounts[c.id] ?? 0} onAdd={(by) => f.add(c.id, by)} />)}
            </View>
            {f.errors.items ? <FieldError>{f.errors.items}</FieldError> : <Txt variant="small" tone="muted">A guess is fine. The collector weighs it.</Txt>}
          </View>
        </Section>
        <Section title="When?">
          <View style={{ gap: space.s, paddingTop: space.s }}>
            <DateStrip value={f.date} onChange={f.setDate} days={days} />
            {f.errors.preferredDate ? <FieldError>{f.errors.preferredDate}</FieldError> : (
              <Txt variant="small" tone="muted">{day ? `${day.collectorName} comes to your society on this day. You get a place right away.` : "A collector confirms this date, or suggests another."}</Txt>
            )}
            {f.user ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.s, paddingTop: space.s }} accessibilityRole="radiogroup">
                {repeats.map(([r, label]) => <Chip key={r} label={label} selected={f.repeat === r} onPress={() => f.setRepeat(r)} />)}
              </View>
            ) : null}
          </View>
        </Section>
        <Section title="Where?">
          <View style={{ gap: space.l, paddingTop: space.s }}>
            <Field label="Address" value={f.text.address} onChangeText={f.change("address")} error={f.errors.address} maxLength={200} autoComplete="street-address" textContentType="fullStreetAddress" hint="Only the collector and your society's manager see this." />
            <PinChoice place={f.place} society={f.society} onChange={f.setPlace} />
            <Field label="Area" value={f.text.area} onChangeText={f.change("area")} error={f.errors.area} maxLength={60} textContentType="sublocality" />
            {f.user ? null : (
              <>
                <Field label="Your name" value={f.text.requesterName} onChangeText={f.change("requesterName")} error={f.errors.requesterName} maxLength={60} autoComplete="name" textContentType="name" autoCapitalize="words" />
                <Field label="Phone" value={f.text.contact} onChangeText={f.change("contact")} error={f.errors.contact} maxLength={19} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" hint="So the collector can call you." />
              </>
            )}
            <Field label="Anything the collector should know? (optional)" value={f.text.instructions} onChangeText={f.change("instructions")} error={f.errors.instructions} maxLength={300} multiline />
          </View>
        </Section>
      </Screen>
      <Footer inset={!typing}>
        {f.problem ? <FieldError>{messageOf(f.problem)}</FieldError> : firstError ? <FieldError>{firstError}</FieldError> : null}
        <Button label={`Book for ${dateInText(f.date)}`} busy={f.busy} onPress={f.submit} />
      </Footer>
    </KeyboardAvoidingView>
  );
}
