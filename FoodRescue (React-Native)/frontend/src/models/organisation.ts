// PHASE 2: a recipient organisation as shown in the sign-up picker.
// The backend's public list only returns these three fields (no phone or contact name).
export interface Organisation {
  id: number;
  name: string;
  organisationType: string; // e.g. "Food bank", "Shelter"
}
