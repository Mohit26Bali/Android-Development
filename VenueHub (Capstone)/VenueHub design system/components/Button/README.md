One primary button per screen, for the action that moves the booking forward.

- Height 48 (`space-7`), radius `radius-md`, label style `button`, sentence case.
- Labels name the result: "Book slot", "Cancel booking". Never "Submit" or "OK".
- Disable while the request is in flight, so a double tap cannot send twice.
- Destructive actions are outlined in `danger` and always open a confirmation.
- Props to implement: `variant` (primary, secondary, danger), `loading`, `disabled`, `onPress`.
