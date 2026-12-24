import type { Item } from "../../models/item";
import { useRole } from "../../state/sessionStore";
import { dateAndTime } from "../../utils/date";
import { call } from "../../utils/person";
import { Fact } from "../common/Fact";
import { Section } from "../common/Section";
import { DeskPhoto } from "./DeskPhoto";

/** What is not on the board. The server sends it to the desk and to the person who posted it. */
export function PrivateFacts({ item }: { item: Item }) {
  const staff = useRole() === "STAFF";
  const d = item.details;
  if (!d) return null;
  const found = item.reportType === "FOUND";
  return (
    <Section title={staff ? "Only the desk sees this" : "Only you and the desk see this"}>
      {staff && d.hasPhoto ? <DeskPhoto id={item.id} /> : null}
      {d.privateDetail ? <Fact icon="lock-outline" text={d.privateDetail} /> : null}
      {found && item.status !== "WITHDRAWN" ? <Fact icon="tray-arrow-down" text={d.receivedAt ? `At the desk since ${dateAndTime(d.receivedAt)}` : staff ? "Not handed in yet" : "Please hand it in at the lost and found desk"} /> : null}
      {!staff && d.hasPhoto ? <Fact icon="image-outline" text="The desk has your photo" /> : null}
      {staff && d.contact ? <Fact icon="phone" text={`Call ${d.reporterName ?? "who posted it"}, ${d.contact}`} onPress={() => call(d.contact!)} /> : d.reporterName ? <Fact icon="account-outline" text={[d.reporterName, d.contact].filter(Boolean).join(", ")} /> : null}
      {d.reference ? <Fact icon="tag-outline" text={d.reference} /> : null}
    </Section>
  );
}
