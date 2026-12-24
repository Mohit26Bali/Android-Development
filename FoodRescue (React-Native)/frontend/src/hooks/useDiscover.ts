// Discover: the chosen category (loaded from the backend), the search words and the sort order (applied on the phone).
import { useCallback, useMemo, useState } from "react";

import { DonationCategory } from "../models/donation";
import { getDonations } from "../services/donationService";
import { discoverSummary, filterDonations, SortMode, sortDonations } from "../utils/discoverFilter";
import { useLoad } from "./useLoad";
import { useNow } from "./useNow";

export function useDiscover() {
  const [category, setCategory] = useState<DonationCategory | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("SOONEST");
  const now = useNow();

  const load = useCallback(() => getDonations(category ?? undefined), [category]);
  const loaded = useLoad(load);

  const visible = useMemo(() => (loaded.data ? sortDonations(filterDonations(loaded.data, query), sort) : []), [loaded.data, query, sort]);
  const summary = useMemo(() => discoverSummary(loaded.data ?? [], now), [loaded.data, now]);

  return { category, setCategory, query, setQuery, sort, setSort, visible, summary, ...loaded };
}
