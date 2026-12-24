import { View } from "react-native";

import { GuestFields } from "../components/account/GuestFields";
import { Chip } from "../components/common/Chip";
import { Field, FieldError } from "../components/common/Field";
import { Form } from "../components/common/Form";
import { Loading } from "../components/common/Loading";
import { Section } from "../components/common/Section";
import { Txt } from "../components/common/Txt";
import { Matches } from "../components/item/Matches";
import { FoundFields } from "../components/report/FoundFields";
import { PastDates } from "../components/report/PastDates";
import { ShapeGrid } from "../components/report/ShapeGrid";
import { useCategories, useLocations } from "../hooks/queries";
import { useReportForm } from "../hooks/useReportForm";
import type { Category, Location } from "../models/item";
import type { ScreenProps } from "../navigation/types";
import { space } from "../theme/tokens";

export function ReportScreen(props: ScreenProps<"Report">) {
  const categories = useCategories();
  const locations = useLocations();
  if (!categories.data) return <Loading query={categories} />;
  if (!locations.data) return <Loading query={locations} />;
  return <ReportForm {...props} categories={categories.data} locations={locations.data} />;
}

const chips = { flexDirection: "row", flexWrap: "wrap", gap: space.s } as const;

function ReportForm({ navigation, route, categories, locations }: ScreenProps<"Report"> & { categories: Category[]; locations: Location[] }) {
  const f = useReportForm(route.params ?? {}, categories, (reported, photoFailed) => navigation.replace("Reported", { reported, photoFailed }));
  const hidden = f.found && f.chosen?.sensitive;
  return (
    <Form action={f.found ? "Post what I found" : "Post what I lost"} busy={f.busy} problem={f.problem} errors={f.errors} onSubmit={f.submit}>
      <View style={chips} accessibilityRole="radiogroup">
        <Chip label="I lost something" selected={!f.found} onPress={() => f.setType("LOST")} />
        <Chip label="I found something" selected={f.found} onPress={() => f.setType("FOUND")} />
      </View>
      <Section title="What is it?">
        <View style={{ gap: space.l, paddingTop: space.s }}>
          <ShapeGrid categories={categories} type={f.type} value={f.category} onChange={f.setCategory} />
          {f.errors.category ? <FieldError>{f.errors.category}</FieldError> : null}
          <Field label="Short name" value={f.text.itemName} onChangeText={f.change("itemName")} error={f.errors.itemName} maxLength={80} placeholder="Blue steel bottle" />
          <Field label="What does it look like? (optional)" value={f.text.description} onChangeText={f.change("description")} error={f.errors.description} maxLength={500} multiline hint={f.found && !hidden ? "Everybody reads this. Leave out one thing that only the owner knows." : undefined} />
          {hidden ? <Txt variant="small" tone="muted">The board only shows “{f.chosen!.name}”, the place and the date. The rest is for the desk.</Txt> : null}
        </View>
      </Section>
      <Section title={f.found ? "Where did you find it?" : "Where did you last have it?"}>
        <View style={{ gap: space.s, paddingTop: space.s }}>
          <View style={chips} accessibilityRole="radiogroup">
            {locations.map((l) => <Chip key={l.id} label={l.name} selected={f.locationId === l.id} onPress={() => f.setLocation(l.id)} />)}
          </View>
          {f.errors.locationId ? <FieldError>{f.errors.locationId}</FieldError> : null}
        </View>
      </Section>
      <Section title="When?">
        <View style={{ gap: space.s, paddingTop: space.s }}>
          <PastDates value={f.date} onChange={f.setDate} />
          {f.errors.eventDate ? <FieldError>{f.errors.eventDate}</FieldError> : null}
        </View>
      </Section>
      {f.matches.length > 0 ? (
        <View style={{ gap: space.s }}>
          <Matches matches={f.matches} yours={!f.found} title={f.found ? "Is somebody looking for it?" : "Is it one of these?"} />
          <Txt variant="small" tone="muted">{f.found ? "Post it anyway, so the owner can claim it." : "If it is, claim it there. You do not need to post anything."}</Txt>
        </View>
      ) : null}
      {f.found ? <FoundFields form={f} /> : null}
      {f.user ? null : (
        <Section title="How can the desk reach you?">
          <View style={{ gap: space.l, paddingTop: space.s }}>
            <GuestFields name={f.text.reporterName} contact={f.text.contact} nameError={f.errors.reporterName} contactError={f.errors.contact} onName={f.change("reporterName")} onContact={f.change("contact")} />
          </View>
        </Section>
      )}
    </Form>
  );
}
