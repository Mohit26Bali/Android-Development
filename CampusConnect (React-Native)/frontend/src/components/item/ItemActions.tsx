import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { View } from "react-native";

import { useChange } from "../../hooks/useChange";
import type { ItemDetails } from "../../models/item";
import { messageOf } from "../../services/ApiError";
import { closeItem, receiveItem, sendPhoto } from "../../services/items";
import type { Photo } from "../../services/photo";
import { useRole } from "../../state/sessionStore";
import { space } from "../../theme/tokens";
import { Button } from "../common/Button";
import { FieldError } from "../common/Field";
import { Section } from "../common/Section";
import { PhotoButtons } from "../report/PhotoButtons";

/** What this person can do with this post. The server decides again when it is sent. */
export function ItemActions({ data: { item, canClose }, reference }: { data: ItemDetails; reference: string | undefined }) {
  const navigation = useNavigation();
  const staff = useRole() === "STAFF";
  const [sure, setSure] = useState(false);
  const close = useChange(() => closeItem(item.id, reference), () => setSure(false));
  const receive = useChange(() => receiveItem(item.id));
  const photo = useChange((p: Photo) => sendPhoto(item.id, p.jpeg, reference));
  const found = item.reportType === "FOUND";
  const open = item.status === "OPEN";
  const own = item.details?.reference != null;
  const question = found ? "Take this post down?" : staff && !own ? "Close this post?" : "Did you get it back?";
  const action = found ? "Take it down" : staff && !own ? "Close this post" : "I have it back";

  if (sure) {
    return (
      <Section title={question}>
        <View style={{ gap: space.s, paddingTop: space.s }}>
          {close.error ? <FieldError>{messageOf(close.error)}</FieldError> : null}
          <Button label={found ? "Yes, take it down" : "Yes, close the post"} busy={close.isPending} onPress={() => close.mutate(undefined)} />
          <Button kind="secondary" label="Go back" disabled={close.isPending} onPress={() => { setSure(false); close.reset(); }} />
        </View>
      </Section>
    );
  }
  return (
    <View style={{ gap: space.m }}>
      {receive.error ? <FieldError>{messageOf(receive.error)}</FieldError> : null}
      {staff && found && open && !item.details?.receivedAt ? <Button icon="tray-arrow-down" label="It was handed in" busy={receive.isPending} onPress={() => receive.mutate(undefined)} /> : null}
      {staff && found ? <Button kind="secondary" icon="account-question-outline" label="See the claims" onPress={() => navigation.navigate("Review", { itemId: item.id })} /> : null}
      {found && open && own && !item.details?.hasPhoto ? (
        <Section title="Add a photo for the desk">
          <View style={{ paddingTop: space.s }}><PhotoButtons onPhoto={photo.mutate} busy={photo.isPending} /></View>
          {photo.error ? <FieldError>{messageOf(photo.error)}</FieldError> : null}
        </Section>
      ) : null}
      {canClose ? <Button kind="secondary" icon={found ? "close" : "check"} label={action} onPress={() => setSure(true)} /> : null}
    </View>
  );
}
