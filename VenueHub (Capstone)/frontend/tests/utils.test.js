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
const { isTokenExpired } = require("../src/utils/token.ts");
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
