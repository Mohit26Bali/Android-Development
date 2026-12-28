// Tests for the app's pure functions: the password and phone rules, the form checks and the token reader.
// Run:  npm test      (no phone and no backend needed)
//
// The password examples are the same ones the backend's API checks use, so the app and the backend agree.
const test = require("node:test");
const assert = require("node:assert/strict");

const { passwordProblem, passwordStrength, isCommonPassword } = require("../src/utils/password.ts");
const { normalizePhone, phoneProblem, formatPhone, phoneForInput } = require("../src/utils/phone.ts");
const { addressLineProblem, cityProblem, pinCodeProblem } = require("../src/utils/address.ts");
const { validateLogin, validateSignUp, validateContact, pickFields } = require("../src/utils/validators.ts");
const { filterFacilities } = require("../src/utils/facilities.ts");
const { isTokenExpired } = require("../src/utils/token.ts");
const { parseInstant, dateKeyOf, addDays, formatTime, formatDay, formatDateTime, formatRange } = require("../src/utils/time.ts");
const { displayStatus, canCancel, groupReservations } = require("../src/utils/bookings.ts");
const { validateBooking } = require("../src/utils/validators.ts");
const { rankFacilities, facilityTypeLabel, illustrationFor, describeCapacity, describeHours } = require("../src/utils/facilities.ts");

test("password: the common ones are refused, including look-alike swaps", () => {
  for (const common of ["Password@123", "P@ssw0rd", "Passw0rd!", "Qwerty@2024", "Welcome1!", "Admin@123"]) {
    assert.equal(isCommonPassword(common), true, common);
    assert.match(passwordProblem(common) ?? "", /too common|Add a/, common);
  }
});

test("password: each broken rule is named in the backend's words", () => {
  assert.equal(passwordProblem("Ab1!"), "Password must be 8 to 72 characters");
  assert.equal(passwordProblem("Abcd 123!"), "Password cannot contain spaces");
  assert.equal(passwordProblem("ABCDEFG1!"), "Add a lowercase letter");
  assert.equal(passwordProblem("abcdefg1!"), "Add an uppercase letter");
  assert.equal(passwordProblem("Abcdefgh!"), "Add a number");
  assert.equal(passwordProblem("Abcdefg12"), "Add a special character such as ! @ # $ %");
});

test("password: a good one passes", () => {
  assert.equal(passwordProblem("Court#Booking42"), null);
  assert.equal(passwordProblem("Demo@1234"), null);
});

test("password: strength labels", () => {
  assert.equal(passwordStrength(""), null);
  assert.equal(passwordStrength("abc").label, "Weak");
  assert.equal(passwordStrength("Abcdefg12").label, "Fair"); // missing only the special character
  assert.equal(passwordStrength("Court#Boo42").label, "Good"); // all rules, 11 characters
  assert.equal(passwordStrength("Court#Booking42").label, "Strong"); // all rules, 12 or more
  assert.equal(passwordStrength("Court#Booking42").accepted, true);
});

test("phone: accepted formats become 10 digits", () => {
  for (const ok of ["9876543210", "98765 43210", "+91 98765-43210", "919876543210", "09876543210", "(98765) 43210"]) {
    assert.equal(normalizePhone(ok), "9876543210", ok);
  }
});

test("phone: bad numbers are refused with a message", () => {
  for (const bad of ["12345", "5876543210", "98765432", "abcdefghij", "+1 9876543210"]) assert.equal(normalizePhone(bad), null, bad);
  assert.equal(phoneProblem(""), "Enter your phone number");
  assert.match(phoneProblem("12345"), /valid 10-digit mobile number/);
  assert.equal(phoneProblem("98765 43210"), null);
  assert.equal(formatPhone("9876543210"), "+91 98765 43210");
  assert.equal(phoneForInput("+91 98765 43210"), "98765 43210"); // the box already shows +91 in front
});

test("address line: junk is refused, real-looking addresses pass", () => {
  for (const junk of ["aaaaaaaaaa", "12345678", "Residence", "abababab", "    "]) assert.notEqual(addressLineProblem(junk), null, junk);
  assert.equal(addressLineProblem("Home"), "House number and street must be between 5 and 150 characters");
  assert.equal(addressLineProblem(""), "Enter your house number and street");
  for (const ok of ["12 Lake View Road", "Flat 4B, Green Park", "Gandhi Nagar", "Sector 5"]) assert.equal(addressLineProblem(ok), null, ok);
});

test("city and PIN code", () => {
  assert.equal(cityProblem(""), "Enter your city");
  assert.equal(cityProblem("123"), "City can only have letters, spaces, dots and dashes");
  assert.equal(cityProblem("Bengaluru"), null);
  assert.equal(cityProblem("St. John's-Town"), null);
  for (const bad of ["012345", "12345", "5600011", "56000A", ""]) assert.notEqual(pinCodeProblem(bad), null, bad);
  assert.equal(pinCodeProblem("560001"), null);
});

test("validateLogin", () => {
  assert.deepEqual(validateLogin({ email: "", password: "" }), { email: "Email is required", password: "Password is required" });
  assert.deepEqual(validateLogin({ email: "nope", password: "x" }), { email: "Enter a valid email address" });
  assert.deepEqual(validateLogin({ email: "a@b.co", password: "x" }), {});
});

test("validateSignUp", () => {
  assert.deepEqual(validateSignUp({ name: "", email: "", password: "" }), { name: "Name is required", email: "Email is required", password: "Password is required" });
  assert.equal(validateSignUp({ name: "A", email: "a@b.co", password: "Court#Booking42" }).name, "Name must be between 2 and 100 characters");
  assert.equal(validateSignUp({ name: "Priya", email: "a@b.co", password: "Password@123" }).password, "That password is too common. Choose something harder to guess.");
  assert.deepEqual(validateSignUp({ name: "Priya Nair", email: "priya@example.com", password: "Court#Booking42" }), {});
});

test("validateContact", () => {
  assert.deepEqual(validateContact({ phone: "", addressLine: "", city: "", pinCode: "" }), {
    phone: "Enter your phone number",
    addressLine: "Enter your house number and street",
    city: "Enter your city",
    pinCode: "Enter your PIN code",
  });
  assert.equal(validateContact({ phone: "98765 43210", addressLine: "Home", city: "Bengaluru", pinCode: "560001" }).addressLine, "House number and street must be between 5 and 150 characters");
  assert.equal(validateContact({ phone: "98765 43210", addressLine: "22 Garden Road", city: "Bengaluru", pinCode: "12345" }).pinCode, "Enter a valid 6-digit PIN code");
  assert.deepEqual(validateContact({ phone: "98765 43210", addressLine: "22 Garden Road", city: "Bengaluru", pinCode: "560001" }), {});
});

test("pickFields keeps only the wanted backend field errors", () => {
  assert.deepEqual(pickFields({ email: "taken", other: "x" }, ["email", "password"]), { email: "taken" });
});

// A token the way the backend makes one: header.payload.signature, payload = base64url JSON with "exp" in seconds.
const tokenExpiringAt = (exp) => `h.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.s`;

test("token: expiry is read from the payload, with a safety margin", () => {
  const now = Date.now();
  assert.equal(isTokenExpired(tokenExpiringAt(Math.floor(now / 1000) + 3600), now), false);
  assert.equal(isTokenExpired(tokenExpiringAt(Math.floor(now / 1000) + 10), now), true); // inside the 30 second margin
  assert.equal(isTokenExpired(tokenExpiringAt(Math.floor(now / 1000) - 1), now), true);
  assert.equal(isTokenExpired("not-a-token", now), true);
});

// --- facilities
const facility = (id, name, type) => ({ id, name, type, description: "", location: "", capacity: 4, rules: "", openingTime: "06:00", closingTime: "22:00", photoUri: null });
const FACILITIES = [facility(1, "Badminton Court 1", "COURT"), facility(2, "Community Hall", "HALL"), facility(3, "Meeting Room A", "ROOM")];

test("facility words", () => {
  assert.equal(facilityTypeLabel("COURT"), "Court");
  assert.equal(facilityTypeLabel("ROOM"), "Room");
  assert.equal(illustrationFor("ROOM"), "meeting-room");
  assert.equal(describeCapacity(4), "Up to 4 people");
  assert.equal(describeCapacity(1), "1 person");
  assert.equal(describeHours("06:00", "22:00"), "06:00 to 22:00");
});

test("rankFacilities: matching facilities first and marked, the rest by name", () => {
  const ranked = rankFacilities(FACILITIES, ["MEETINGS"]);
  assert.deepEqual(ranked.map((r) => r.facility.name), ["Meeting Room A", "Badminton Court 1", "Community Hall"]);
  assert.deepEqual(ranked.map((r) => r.suggested), [true, false, false]);
});

test("rankFacilities: several interests, and no interests", () => {
  const sports = rankFacilities(FACILITIES, ["SPORTS_FITNESS", "EVENTS_PARTIES"]);
  assert.deepEqual(sports.map((r) => r.facility.name), ["Badminton Court 1", "Community Hall", "Meeting Room A"]);
  assert.deepEqual(sports.map((r) => r.suggested), [true, true, false]);
  const none = rankFacilities(FACILITIES, []);
  assert.deepEqual(none.map((r) => r.facility.name), ["Badminton Court 1", "Community Hall", "Meeting Room A"]);
  assert.equal(none.some((r) => r.suggested), false);
  assert.equal(rankFacilities(FACILITIES, ["OTHER"]).some((r) => r.suggested), false);
  assert.equal(rankFacilities([], ["MEETINGS"]).length, 0);
});

// --- time (the venue's time, Asia/Kolkata = UTC+5:30, whatever zone the phone is in)
test("time: UTC instants are shown in the venue's time", () => {
  assert.equal(formatTime("2026-12-27T04:30:00Z"), "10:00");
  assert.equal(formatTime("2026-12-27T18:30:00Z"), "00:00"); // midnight in the venue is 18:30 UTC the day before
  assert.equal(formatRange("2026-12-27T04:30:00Z", "2026-12-27T05:30:00Z"), "10:00 to 11:00");
  assert.equal(formatDateTime("2026-12-27T04:30:00Z"), "Sun 27 Dec, 10:00");
  assert.equal(formatDay("2026-12-29"), "Tue 29 Dec");
});

test("time: the venue's day changes at 18:30 UTC", () => {
  assert.equal(dateKeyOf(Date.parse("2026-12-27T18:29:00Z")), "2026-12-27");
  assert.equal(dateKeyOf(Date.parse("2026-12-27T18:30:00Z")), "2026-12-28");
});

test("time: adding days, across a month and a year", () => {
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2027-02-27", 2), "2027-03-01");
});

test("time: extra fractional digits do not break reading a moment", () => {
  assert.equal(parseInstant("2026-12-26T12:00:01.123456Z"), Date.parse("2026-12-26T12:00:01.123Z"));
});


// --- bookings
const NOW = Date.parse("2026-12-27T00:00:00Z");
const reservation = (id, status, startIso, endIso, cancelBy, payBy = null) => ({ id, status, startAt: startIso, endAt: endIso, cancelBy, facilityId: 1, facilityName: "Court", slotId: id, hours: 1, purpose: null, attendees: 1, note: null, createdAt: startIso, cancelledAt: null, memberName: null, amountPaise: 0, payBy });
const FUTURE = reservation(1, "CONFIRMED", "2026-12-28T04:30:00Z", "2026-12-28T05:30:00Z", "2026-12-28T02:30:00Z");
const SOON = reservation(2, "CONFIRMED", "2026-12-27T01:00:00Z", "2026-12-27T02:00:00Z", "2026-12-26T23:00:00Z"); // cutoff already passed
const PAST = reservation(3, "CONFIRMED", "2026-12-20T04:30:00Z", "2026-12-20T05:30:00Z", "2026-12-20T02:30:00Z");
const CANCELLED = reservation(4, "CANCELLED", "2026-12-29T04:30:00Z", "2026-12-29T05:30:00Z", null);

test("bookings: status words", () => {
  assert.equal(displayStatus(FUTURE, NOW), "Confirmed");
  assert.equal(displayStatus(PAST, NOW), "Past");
  assert.equal(displayStatus(CANCELLED, NOW), "Cancelled");
});

test("bookings: Cancel is offered only before the cutoff", () => {
  assert.equal(canCancel(FUTURE, NOW), true);
  assert.equal(canCancel(SOON, NOW), false); // the cutoff has passed
  assert.equal(canCancel(PAST, NOW), false);
  assert.equal(canCancel(CANCELLED, NOW), false);
});

test("bookings: grouped as upcoming (soonest first) and earlier (latest first)", () => {
  const later = reservation(5, "CONFIRMED", "2026-12-30T04:30:00Z", "2026-12-30T05:30:00Z", "2026-12-30T02:30:00Z");
  const groups = groupReservations([later, PAST, CANCELLED, FUTURE, SOON], NOW);
  assert.deepEqual(groups.upcoming.map((r) => r.id), [2, 1, 5]);
  assert.deepEqual(groups.earlier.map((r) => r.id), [4, 3]);
});

test("validateBooking: attendees never above capacity", () => {
  assert.deepEqual(validateBooking({ attendees: 2, hours: 1, purposeId: null, note: "" }, 4, 2, false), {});
  assert.equal(validateBooking({ attendees: 5, hours: 1, purposeId: null, note: "" }, 4, 2, false).attendees, "This facility holds at most 4 people");
  assert.equal(validateBooking({ attendees: 0, hours: 1, purposeId: null, note: "" }, 4, 2, false).attendees, "At least 1 person");
  assert.equal(validateBooking({ attendees: 1, hours: 1, purposeId: null, note: "x".repeat(201) }, 4, 2, false).note, "Note is too long");
});

test("validateBooking: hours between 1 and what fits", () => {
  assert.equal(validateBooking({ attendees: 1, hours: 3, purposeId: null, note: "" }, 4, 2, false).hours, "At most 2 hours from this time");
  assert.equal(validateBooking({ attendees: 1, hours: 0, purposeId: null, note: "" }, 4, 2, false).hours, "At least 1 hour");
  assert.equal(validateBooking({ attendees: 1, hours: 2, purposeId: null, note: "" }, 4, 1, false).hours, "This time can only be booked for one hour");
});

// ---- administrator screens ----
const { toInstant, formatHour } = require("../src/utils/time.ts");
const { blockReasonProblem } = require("../src/utils/validators.ts");

test("toInstant: the venue's clock hour becomes the exact UTC moment (UTC+5:30)", () => {
  assert.equal(toInstant("2026-12-29", 10), "2026-12-29T04:30:00.000Z");
  assert.equal(toInstant("2026-12-29", 0), "2026-12-28T18:30:00.000Z"); // midnight is the evening before in UTC
  assert.equal(toInstant("2026-12-29", 24), "2026-12-29T18:30:00.000Z"); // 24:00 is the end of the day
  assert.equal(formatTime(toInstant("2026-12-29", 10)), "10:00"); // and it reads back the same
});

test("formatHour: always two digits", () => {
  assert.equal(formatHour(9), "09:00");
  assert.equal(formatHour(24), "24:00");
});

test("blockReasonProblem: a reason is required and kept short", () => {
  assert.equal(blockReasonProblem("   "), "Give a reason");
  assert.equal(blockReasonProblem("Floor polishing"), undefined);
  assert.equal(blockReasonProblem("x".repeat(201)), "Reason is too long");
});

// ---- booking allowance ----
const { usageWords } = require("../src/utils/bookings.ts");

test("usageWords: says how much is used, and when the limit is reached", () => {
  assert.deepEqual(usageWords(3, 8), { text: "3 of 8 used", full: false });
  assert.deepEqual(usageWords(8, 8), { text: "8 of 8 used", full: true });
  assert.equal(usageWords(9, 8).full, true); // never negative, still "full"
});

// ---- multi-hour bookings ----
const { bookableHours, hoursWord } = require("../src/utils/bookings.ts");
const { describeLongest } = require("../src/utils/facilities.ts");

test("bookableHours: back-to-back free slots, capped by the facility's longest booking", () => {
  const slot = (id, start, end) => ({ id, startAt: start, endAt: end });
  const day = [
    slot(1, "2026-12-30T04:30:00Z", "2026-12-30T05:30:00Z"), // 10:00
    slot(2, "2026-12-30T05:30:00Z", "2026-12-30T06:30:00Z"), // 11:00
    slot(3, "2026-12-30T06:30:00Z", "2026-12-30T07:30:00Z"), // 12:00
    slot(5, "2026-12-30T08:30:00Z", "2026-12-30T09:30:00Z"), // 14:00 (13:00 is taken: a gap)
  ];
  assert.equal(bookableHours(day, 0, 4), 3); // stops at the gap
  assert.equal(bookableHours(day, 0, 2), 2); // capped by the facility
  assert.equal(bookableHours(day, 2, 4), 1); // the next free slot does not touch
  assert.equal(bookableHours(day, 3, 4), 1); // the last slot of the list
  assert.equal(bookableHours(day, -1, 4), 1); // nothing chosen
});

test("hoursWord and describeLongest", () => {
  assert.equal(hoursWord(1), "1 hour");
  assert.equal(hoursWord(3), "3 hours");
  assert.equal(describeLongest(1), "1 hour at a time");
  assert.equal(describeLongest(4), "Up to 4 hours per booking");
});

// ---- booking purposes ----
const { allowedHours } = require("../src/utils/bookings.ts");

test("allowedHours: a purpose can shorten what fits, never lengthen it", () => {
  assert.equal(allowedHours(8, null), 8); // no purpose chosen: what fits
  assert.equal(allowedHours(8, 2), 2); // a class: 2 hours
  assert.equal(allowedHours(3, 8), 3); // a wedding, but only 3 hours are free in a row
  assert.equal(allowedHours(0, 2), 1); // never below one hour
});

test("validateBooking: a purpose is required when the facility has purposes", () => {
  const values = { attendees: 1, hours: 1, purposeId: null, note: "" };
  assert.equal(validateBooking(values, 4, 2, true).purposeId, "Choose what it is for");
  assert.equal(validateBooking({ ...values, purposeId: 3 }, 4, 2, true).purposeId, undefined);
  assert.equal(validateBooking(values, 4, 2, false).purposeId, undefined); // no purposes: no question
});

// ---- money and payment ----
const { formatRupees, describePrice, describeHold } = require("../src/utils/money.ts");
const { secondsToPay, countdownText } = require("../src/utils/bookings.ts");

test("formatRupees: whole paise as rupees, Indian grouping", () => {
  assert.equal(formatRupees(30000), "\u20B9300");
  assert.equal(formatRupees(150000), "\u20B91,500");
  assert.equal(formatRupees(15000000), "\u20B91,50,000");
  assert.equal(formatRupees(9950), "\u20B999.50");
  assert.equal(formatRupees(0), "\u20B90");
  assert.equal(describePrice(0), "Free");
  assert.equal(describePrice(30000), "\u20B9300 per hour");
  assert.equal(describeHold(600), "10 minutes");
  assert.equal(describeHold(60), "1 minute");
  assert.equal(describeHold(45), "45 seconds");
});

test("bookings: awaiting payment, expired, and the countdown", () => {
  const pending = reservation(7, "PENDING_PAYMENT", "2026-12-29T04:30:00Z", "2026-12-29T05:30:00Z", "2026-12-29T02:30:00Z", "2026-12-27T00:10:00Z");
  assert.equal(displayStatus(pending, NOW), "Awaiting payment");
  assert.equal(secondsToPay(pending, NOW), 600);
  assert.equal(countdownText(581), "09:41");
  assert.equal(displayStatus(pending, Date.parse("2026-12-27T00:10:01Z")), "Expired"); // the hold ran out
  assert.equal(secondsToPay(pending, Date.parse("2026-12-27T00:11:00Z")), 0); // never below zero
  assert.equal(displayStatus(reservation(8, "EXPIRED", "2026-12-28T04:30:00Z", "2026-12-28T05:30:00Z", null), NOW), "Expired");
  assert.equal(secondsToPay(FUTURE, NOW), null); // a confirmed booking has nothing to pay
  assert.equal(canCancel(pending, NOW), false); // an unpaid one is given up, not "cancelled before the cutoff"
  const groups = groupReservations([pending, PAST, FUTURE], NOW);
  assert.deepEqual(groups.upcoming.map((r) => r.id), [1, 7]); // soonest first: both are upcoming, the past one is not
});

// ---- administrator forms: facilities and purposes ----
const { rupeesToPaise, paiseToRupeesText } = require("../src/utils/money.ts");
const { EMPTY_FACILITY, validateFacility, facilityBody, facilityFieldErrors, facilityToValues, validatePurpose, purposeBody } = require("../src/utils/adminForms.ts");

test("rupeesToPaise: typed rupees become exact whole paise (no floating point)", () => {
  assert.equal(rupeesToPaise("300"), 30000);
  assert.equal(rupeesToPaise("99.5"), 9950);
  assert.equal(rupeesToPaise("99.10"), 9910); // 99.10 * 100 would be 9909.999... in floating point
  assert.equal(rupeesToPaise("1,500"), 150000);
  assert.equal(rupeesToPaise("0"), 0);
  assert.equal(rupeesToPaise(" 12 "), 1200);
  for (const bad of ["", "abc", "-5", "1.234", "1e3", "12.", ".5"]) assert.equal(rupeesToPaise(bad), null, bad);
  assert.equal(paiseToRupeesText(30000), "300");
  assert.equal(paiseToRupeesText(9950), "99.50");
  assert.equal(paiseToRupeesText(0), "0");
});

test("validateFacility: each broken field is named in the backend's words", () => {
  const good = { ...EMPTY_FACILITY, name: "Squash Court", description: "Glass-backed court.", location: "Sports Complex", rules: "Clean shoes only." };
  assert.deepEqual(validateFacility(good), {});
  assert.equal(validateFacility({ ...good, name: "  " }).name, "Name is required");
  assert.equal(validateFacility({ ...good, capacity: "0" }).capacity, "Capacity must be at least 1");
  assert.equal(validateFacility({ ...good, maxHours: "13" }).maxHours, "Longest booking must be 1 to 12 hours");
  assert.match(validateFacility({ ...good, price: "three hundred" }).price, /Enter a price in rupees/);
  assert.equal(validateFacility({ ...good, openingTime: "9am" }).openingTime, "Use 24-hour time, such as 09:00");
  assert.equal(validateFacility({ ...good, openingTime: "18:00", closingTime: "09:00" }).closingTime, "Closing time must be after opening time");
  assert.equal(validateFacility({ ...good, openingTime: "09:00", closingTime: "09:30" }).closingTime, "Opening hours must fit at least one 60-minute slot");
  assert.equal(validateFacility({ ...good, openingTime: "09:00", closingTime: "09:30" }, 30).closingTime, undefined); // a 30-minute slot fits
});

test("facilityBody and facilityToValues: typed text to the numbers sent, and back", () => {
  const values = { ...EMPTY_FACILITY, name: " Hall ", price: "1,500", capacity: "60", maxHours: "8", openingTime: "08:00", closingTime: "21:00" };
  const body = facilityBody(values);
  assert.equal(body.name, "Hall"); // trimmed
  assert.equal(body.pricePerHourPaise, 150000);
  assert.equal(body.capacity, 60);
  assert.equal(body.maxHours, 8);
  const back = facilityToValues({ id: 1, name: "Hall", type: "HALL", description: "d", location: "l", capacity: 60, maxHours: 8, pricePerHourPaise: 150000, rules: "r", openingTime: "08:00:00", closingTime: "21:00", photoUrl: null, active: false });
  assert.equal(back.price, "1500");
  assert.equal(back.openingTime, "08:00"); // seconds dropped, as an edit box shows it
  assert.equal(back.active, false);
});

test("facilityFieldErrors: the server's price field is shown under OUR price box", () => {
  const shown = facilityFieldErrors({ pricePerHourPaise: "Price cannot be negative", name: "Name is required", other: "ignored" });
  assert.equal(shown.price, "Price cannot be negative");
  assert.equal(shown.name, "Name is required");
  assert.equal(shown.other, undefined);
});

test("validatePurpose and purposeBody", () => {
  assert.deepEqual(validatePurpose({ name: "Wedding", facilityType: "HALL", maxHours: "8", active: true }), {});
  assert.equal(validatePurpose({ name: " ", facilityType: null, maxHours: "2", active: true }).name, "Name is required");
  assert.equal(validatePurpose({ name: "x".repeat(61), facilityType: null, maxHours: "2", active: true }).name, "Name is too long");
  assert.equal(validatePurpose({ name: "Class", facilityType: null, maxHours: "0", active: true }).maxHours, "Longest booking must be 1 to 12 hours");
  assert.deepEqual(purposeBody({ name: " Class ", facilityType: null, maxHours: "2", active: true }), { name: "Class", facilityType: null, maxHours: 2, active: true });
});

// ---- facility photo and slots (administrator) ----
const { decodeBase64 } = require("../src/utils/base64.ts");
const { photoType, toPhotoPart } = require("../src/utils/photoUpload.ts");
const { slotSummary, slotStateWord } = require("../src/utils/adminSlots.ts");

test("decodeBase64: text to the exact bytes, with or without padding", () => {
  assert.deepEqual(Array.from(decodeBase64("SGVsbG8=")), [72, 101, 108, 108, 111]); // "Hello"
  assert.deepEqual(Array.from(decodeBase64("SGVsbG8")), [72, 101, 108, 108, 111]);
  assert.deepEqual(Array.from(decodeBase64("/9j/4A==")), [0xff, 0xd8, 0xff, 0xe0]); // the start of every JPEG
  assert.equal(decodeBase64("").length, 0);
});

test("photoType and toPhotoPart: what is uploaded and with which type", () => {
  assert.equal(photoType({ uri: "file:///a/b.png", mimeType: "image/png" }), "image/png"); // the picker's claim wins
  assert.equal(photoType({ uri: "file:///a/b.PNG?x=1", mimeType: null }), "image/png"); // else the file name
  assert.equal(photoType({ uri: "file:///a/photo", mimeType: null }), "image/jpeg"); // else JPEG (a camera makes JPEG)
  assert.equal(photoType({ uri: "file:///a/b.gif", mimeType: "image/gif" }), "image/jpeg"); // not one of the three: safe default
  const part = toPhotoPart({ uri: "file:///a/b.jpg", mimeType: "image/jpeg", base64: "/9j/4A==" });
  assert.deepEqual(Array.from(part.bytes), [0xff, 0xd8, 0xff, 0xe0]);
  assert.equal(part.type, "image/jpeg");
  assert.throws(() => toPhotoPart({ uri: "file:///a/b.jpg", base64: null }), /could not be read/);
});

test("slotSummary: counts by state, only the ones that occur", () => {
  const slot = (state) => ({ id: 1, startAt: "2026-12-30T04:30:00Z", endAt: "2026-12-30T05:30:00Z", state, reservationId: null, memberName: null, reservationStatus: null, blockReason: null });
  assert.equal(slotSummary([]), "No slots on this day");
  assert.equal(slotSummary([slot("FREE"), slot("FREE"), slot("BOOKED"), slot("BLOCKED")]), "2 free, 1 booked, 1 blocked");
  assert.equal(slotSummary([slot("CLOSED"), slot("PAST")]), "1 closed, 1 past");
  assert.equal(slotStateWord("BOOKED"), "Booked");
});

// ---- profile editing ----
const { nameProblem } = require("../src/utils/validators.ts");
const { validatePasswordChange, passwordChangeFieldErrors } = require("../src/utils/passwordChange.ts");

test("nameProblem: the backend's words, and sign-up still uses it", () => {
  assert.equal(nameProblem("  "), "Name is required");
  assert.equal(nameProblem("A"), "Name must be between 2 and 100 characters");
  assert.equal(nameProblem("x".repeat(101)), "Name must be between 2 and 100 characters");
  assert.equal(nameProblem(" Asha Rao "), undefined);
  assert.equal(validateSignUp({ name: "A", email: "a@b.co", password: "Zebra!Quartz58" }).name, "Name must be between 2 and 100 characters");
});

test("validatePasswordChange: current, new (sign-up rules), different, and typed twice", () => {
  const ok = { currentPassword: "Demo@1234", newPassword: "Zebra!Quartz58", confirmPassword: "Zebra!Quartz58" };
  assert.deepEqual(validatePasswordChange(ok), {});
  assert.equal(validatePasswordChange({ ...ok, currentPassword: "" }).currentPassword, "Enter your current password");
  assert.equal(validatePasswordChange({ ...ok, newPassword: "", confirmPassword: "" }).newPassword, "Enter a new password");
  assert.equal(validatePasswordChange({ ...ok, newPassword: "short", confirmPassword: "short" }).newPassword, "Password must be 8 to 72 characters");
  assert.match(validatePasswordChange({ ...ok, newPassword: "Password@123", confirmPassword: "Password@123" }).newPassword, /too common/); // a common password is refused
  assert.equal(validatePasswordChange({ ...ok, newPassword: "Zebra!Quartz58", confirmPassword: "Zebra!Quartz59" }).confirmPassword, "The two passwords are not the same");
  assert.equal(validatePasswordChange({ currentPassword: "Zebra!Quartz58", newPassword: "Zebra!Quartz58", confirmPassword: "Zebra!Quartz58" }).newPassword, "Choose a password different from the current one");
  assert.equal(passwordChangeFieldErrors({ currentPassword: "Your current password is not correct", other: "x" }).currentPassword, "Your current password is not correct");
});

// ---- the calendar ----
const { monthKeyOf, monthTitle, addMonths, monthBounds, monthWeeks } = require("../src/utils/calendar.ts");

test("calendar: months, titles and moving between them (year ends, leap years)", () => {
  assert.equal(monthKeyOf("2026-12-29"), "2026-12");
  assert.equal(monthTitle("2026-12"), "December 2026");
  assert.equal(addMonths("2026-12", 1), "2027-01");
  assert.equal(addMonths("2027-01", -1), "2026-12");
  assert.equal(addMonths("2026-03", -14), "2025-01");
  assert.deepEqual(monthBounds("2028-02"), { first: "2028-02-01", last: "2028-02-29" }); // a leap year
  assert.deepEqual(monthBounds("2027-02"), { first: "2027-02-01", last: "2027-02-28" });
  assert.equal(monthBounds("2026-12").last, "2026-12-31");
});

test("calendar: the month grid is rows of 7, Monday first, blanks before the 1st and after the last day", () => {
  const dec = monthWeeks("2026-12"); // 1 Dec 2026 is a Tuesday
  assert.ok(dec.every((week) => week.length === 7));
  assert.deepEqual(dec[0], [null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
  assert.equal(dec.flat().filter((d) => d !== null).length, 31);
  assert.equal(dec[dec.length - 1][3], "2026-12-31"); // a Thursday, the fourth column
  assert.equal(dec[dec.length - 1][4], null);
  const feb = monthWeeks("2027-02"); // 1 Feb 2027 is a Monday and the month has exactly 28 days: four full weeks
  assert.equal(feb.length, 4);
  assert.equal(feb[0][0], "2027-02-01");
  const jan = monthWeeks("2027-01"); // 1 Jan 2027 is a Friday
  assert.deepEqual(jan[0].slice(0, 5), [null, null, null, null, "2027-01-01"]);
  const aug = monthWeeks("2026-11"); // 1 Nov 2026 is a Sunday: six blanks first
  assert.equal(aug[0].filter((d) => d === null).length, 6);
  assert.equal(aug[0][6], "2026-11-01");
});

// ---- the allowance card's titles ----
const { usageTitle } = require("../src/utils/bookings.ts");

test("usageTitle: the server's sentence-style label becomes a proper title", () => {
  assert.equal(usageTitle("YEAR", "the year 2026"), "Year 2026");
  assert.equal(usageTitle("WEEK", "the week of 28 Dec"), "Week of 28 Dec");
  assert.equal(usageTitle("MONTH", "December 2026"), "December 2026");
});

test("filterFacilities: search, type and sort", () => {
  const f = (id, name, type, price, location = "Indiranagar") => ({ suggested: false, facility: { id, name, type, pricePerHourPaise: price, location, description: "" } });
  const list = [f(1, "Badminton Court 1", "COURT", 30000), f(2, "Seminar Hall", "HALL", 200000, "Koramangala"), f(3, "Meeting Room A", "ROOM", 50000)];
  assert.deepEqual(filterFacilities(list, "", "ALL", "recommended").map((x) => x.facility.id), [1, 2, 3]);
  assert.deepEqual(filterFacilities(list, "kora hall", "ALL", "recommended").map((x) => x.facility.id), [2]);
  assert.deepEqual(filterFacilities(list, "", "ROOM", "recommended").map((x) => x.facility.id), [3]);
  assert.deepEqual(filterFacilities(list, "", "ALL", "priceHigh").map((x) => x.facility.id), [2, 3, 1]);
  assert.deepEqual(filterFacilities(list, "", "ALL", "priceLow").map((x) => x.facility.id), [1, 3, 2]);
});
