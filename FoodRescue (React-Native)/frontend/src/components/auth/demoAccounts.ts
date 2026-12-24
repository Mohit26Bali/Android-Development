// The demo accounts created by the backend's seed data (all share one password).
// Only used for the quick demo buttons. Never put real passwords here.
export interface DemoAccount {
  label: string; // text on the button
  email: string;
}

export const DEMO_PASSWORD = "Demo@1234";

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { label: "Donor", email: "donor@foodrescue.com" },
  { label: "Food bank", email: "foodbank@foodrescue.com" },
  { label: "Shelter", email: "shelter@foodrescue.com" },
  { label: "Operator", email: "operator@foodrescue.com" },
];
