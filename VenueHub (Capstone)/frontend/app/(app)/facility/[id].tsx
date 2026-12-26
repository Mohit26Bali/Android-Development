/**
 * Route: "/facility/3" (one facility; the number is its id).
 *
 * Layer:   route
 * Links:   shows screens/FacilityDetailScreen, which reads the id from the address. Opened from the facility list,
 *          and covers the tab bar, so Back returns to the list.
 */
export { FacilityDetailScreen as default } from "@/screens";
