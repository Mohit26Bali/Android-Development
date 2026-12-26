The signature component: one bookable slot and its state.

- Every state has a word, so colour is never the only signal.
- Three columns on phones, 8 gap, 56 high, radius `radius-sm`, time in style `time`.
- Free and Selected are pressable. Yours opens the booking. Taken and Closed are disabled.
- The specification returns only available slots. Yours, Taken and Closed need the API to send a status for each slot, with no member details. Until then render Free and Selected only.
