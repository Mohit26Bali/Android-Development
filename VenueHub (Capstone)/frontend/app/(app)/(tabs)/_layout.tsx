/**
 * Route: the tab bar of the signed-in app.
 *
 * Layer:   route
 * Links:   shows navigation/RoleTabs, which picks the member's tabs or the administrator's.
 *          The tab screens live next to this file: index (Facilities), bookings (My bookings), reservations and
 *          blocks (administrator), account (Account).
 * Why:     "(tabs)" is a group, so it adds nothing to the address: the Facilities tab is "/" and Account is "/account".
 */
export { RoleTabs as default } from "@/navigation";
