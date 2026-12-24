import type { Place } from "../../models/live";

export interface MapPin {
  key: string;
  place: Place;
  label: string;
  chosen?: boolean;
}

export interface PlacesMapProps {
  pins: MapPin[];
  truck: Place | null;
  /** The truck was last seen here, a while ago. */
  truckLost?: boolean;
  /** Without this the map is a picture: it does not take over the finger while scrolling. */
  onPin?: (key: string) => void;
  /** Space at the bottom that is covered by a card. */
  covered?: number;
}
