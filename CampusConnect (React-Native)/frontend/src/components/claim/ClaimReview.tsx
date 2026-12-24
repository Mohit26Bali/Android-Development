import { useState } from "react";
import { View } from "react-native";

import { useChange } from "../../hooks/useChange";
import type { Claim } from "../../models/claim";
import { messageOf } from "../../services/ApiError";
import { reviewClaim } from "../../services/claims";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { dateAndTime } from "../../utils/date";
import { call, optional } from "../../utils/person";
import { Button } from "../common/Button";
import { Fact } from "../common/Fact";
import { Field, FieldError } from "../common/Field";
import { Txt } from "../common/Txt";

const outcome = { SUBMITTED: "", APPROVED: "Approved", REJECTED: "Rejected" };

/** One person's answer, and the desk's decision. An approval cannot be undone, so it is asked twice. */
export function ClaimReview({ claim: c, others }: { claim: Claim; others: number }) {
  const s = useStyles();
  const [sure, setSure] = useState<"APPROVED" | "REJECTED" | null>(null);
  const [note, setNote] = useState("");
  const review = useChange((status: "APPROVED" | "REJECTED") => reviewClaim(c.id, status, optional(note)), () => setSure(null));
  const approve = sure === "APPROVED";
  return (
    <View style={s.card}>
      <Txt variant="title">{c.claimantName}</Txt>
      <Txt variant="small" tone="muted">Claimed {dateAndTime(c.createdAt)}</Txt>
      <Txt style={s.answer}>{c.identifyingDetails}</Txt>
      <Fact icon="phone" text={`Call ${c.contact}`} onPress={() => call(c.contact)} />
      {c.status !== "SUBMITTED" ? (
        <Txt variant="strong">{outcome[c.status]}{c.decisionNote ? `: ${c.decisionNote}` : ""}</Txt>
      ) : c.mine ? (
        <Txt variant="strong">This is your own claim. A colleague has to decide.</Txt>
      ) : sure ? (
        <View style={s.actions}>
          <Txt variant="strong">
            {approve ? `Give it to ${c.claimantName}?${others > 0 ? " The other claims are rejected." : ""} This cannot be undone.` : `Reject this claim? ${c.claimantName} cannot claim it again.`}
          </Txt>
          <Field label="Note for them (optional)" value={note} onChangeText={setNote} maxLength={300} />
          {review.error ? <FieldError>{messageOf(review.error)}</FieldError> : null}
          <Button label={approve ? "Yes, approve" : "Yes, reject"} busy={review.isPending} onPress={() => review.mutate(sure)} />
          <Button kind="secondary" label="Go back" disabled={review.isPending} onPress={() => { setSure(null); review.reset(); }} />
        </View>
      ) : (
        <View style={s.choice}>
          <Button grow kind="secondary" label="Reject" onPress={() => setSure("REJECTED")} />
          <Button grow label="Approve" onPress={() => setSure("APPROVED")} />
        </View>
      )}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  card: { padding: space.l, borderRadius: radius.card, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  answer: { paddingVertical: space.s },
  actions: { gap: space.s, paddingTop: space.s },
  choice: { flexDirection: "row", gap: space.s, paddingTop: space.s },
}));
