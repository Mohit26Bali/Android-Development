// What the viewer can DO with a donation, depending on who they are:
//   organisation -> reserve it       operator -> mark it collected       donor -> nothing (they only watch the status)
import { Donation } from "../../models/donation";
import { Role } from "../../models/auth";
import { Reservation } from "../../models/reservation";
import { CompleteSection } from "./CompleteSection";
import { ReserveSection } from "./ReserveSection";

interface DonationActionsProps {
  donation: Donation;
  role: Role;
  onReserved: (reservation: Reservation) => void;
  onChanged: () => void; // something changed (or was refused): reload the donation
}

export function DonationActions({ donation, role, onReserved, onChanged }: DonationActionsProps) {
  if (role === "ORGANISATION") return <ReserveSection donation={donation} onReserved={onReserved} onRefused={onChanged} />;
  if (role === "OPERATOR") return <CompleteSection donation={donation} onFinished={onChanged} />;
  return null;
}
