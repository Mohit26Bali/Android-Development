import { CommuteView } from "../components/now/CommuteView";
import { useCommute } from "../state/commuteStore";
import { WelcomeView } from "./WelcomeView";

export function NowScreen() {
  const { commute, ready } = useCommute();
  if (!ready) return null;
  if (!commute) return <WelcomeView />;
  // The key starts fresh for another stop, so no number of the old one is left on screen
  return <CommuteView key={`${commute.routeId}-${commute.stopId}`} commute={commute} />;
}
