/**
 * Route: "/booking/7" (change booking 7: who is coming, or move it to another time).
 *
 * Layer:   route
 * Links:   shows screens/EditBookingScreen, which reads the id from the address. Opened from "Change booking" on a card in
 *          My bookings, and covers the tab bar, so Back returns to the list.
 */
export { EditBookingScreen as default } from "@/screens";
