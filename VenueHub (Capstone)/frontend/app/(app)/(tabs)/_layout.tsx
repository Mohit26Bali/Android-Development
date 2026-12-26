/**
 * Route: the tab bar of the signed-in app.
 *
 * Layer:   route
 * Links:   shows navigation/MemberTabs. The tab screens live next to this file: index (Facilities), account (Account).
 * Why:     "(tabs)" is a group, so it adds nothing to the address: the Facilities tab is "/" and Account is "/account".
 */
export { MemberTabs as default } from "@/navigation";
