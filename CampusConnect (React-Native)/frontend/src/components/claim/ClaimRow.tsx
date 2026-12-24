import type { Claim } from "../../models/claim";
import { dateAndTime } from "../../utils/date";
import { ItemRow } from "../item/ItemRow";

function progress(c: Claim) {
  if (c.handedOverAt) return `Picked up ${dateAndTime(c.handedOverAt)}`;
  if (c.status === "REJECTED") return `Not approved.${c.decisionNote ? ` ${c.decisionNote}` : " If you think that is wrong, go to the desk."}`;
  return "Claimed. The desk is looking at your answer.";
}

/** A claim that needs nothing from its owner right now. */
export const ClaimRow = ({ claim, onPress }: { claim: Claim; onPress: () => void }) => <ItemRow item={claim.item} detail={progress(claim)} onPress={onPress} />;
