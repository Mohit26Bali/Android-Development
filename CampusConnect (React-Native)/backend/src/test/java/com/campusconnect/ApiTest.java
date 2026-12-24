package com.campusconnect;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import com.campusconnect.repository.LocationRepository;
import com.jayway.jsonpath.JsonPath;

/** Every rule in the brief and in our own additions, through the real HTTP layer and MySQL. Each test is rolled back. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ApiTest {

    private static final String SECRET = ",\"privateDetail\":\"Four keys and a red torch\"";
    private static final String GUEST = "\"claimantName\":\"Rohan\",\"contact\":\"90000 01002\",";

    @Autowired MockMvc mvc;
    @Autowired LocationRepository locations;

    private final LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
    private final Map<String, String> tokens = new HashMap<>();
    private long library;
    private long readingRoom;
    private long sports;

    @BeforeEach
    void places() {
        library = place("Library");
        readingRoom = place("Reading Room");
        sports = place("Sports Complex");
    }

    private long place(String name) {
        return locations.findAll().stream().filter(l -> l.getName().equals(name)).findFirst().orElseThrow().getId();
    }

    // who = "student", "desk", ... or null for a guest. The token is real, so the whole security chain is tested.
    private ResultActions send(String who, MockHttpServletRequestBuilder request, String body) throws Exception {
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        if (who != null) {
            if (!tokens.containsKey(who)) {
                tokens.put(who, JsonPath.read(text(send(null, post("/api/auth/login"),
                        "{\"email\":\"%s@campusconnect.test\",\"password\":\"Demo@1234\"}".formatted(who)).andExpect(status().isOk())), "$.token"));
            }
            request.header("Authorization", "Bearer " + tokens.get(who));
        }
        return mvc.perform(request);
    }

    private ResultActions read(String who, String url) throws Exception {
        return send(who, get(url), null);
    }

    private static String text(ResultActions r) throws Exception {
        return r.andReturn().getResponse().getContentAsString();
    }

    private static String body(String type, String category, String name, long place, LocalDate date, String extra) {
        return "{\"reportType\":\"%s\",\"category\":\"%s\",\"itemName\":\"%s\",\"locationId\":%d,\"eventDate\":\"%s\"%s}"
                .formatted(type, category, name, place, date, extra);
    }

    private String report(String who, String type, String category, String name, long place, LocalDate date, String extra) throws Exception {
        return text(send(who, post("/api/items"), body(type, category, name, place, date, extra)).andExpect(status().isCreated()));
    }

    private int found(String who, String category, String name, String extra) throws Exception {
        return JsonPath.read(report(who, "FOUND", category, name, library, today, extra), "$.item.id");
    }

    private ResultActions claim(String who, int item, String extra) throws Exception {
        return send(who, post("/api/items/" + item + "/claims"), "{" + (who == null ? GUEST : "") + "\"identifyingDetails\":\"Four keys\"" + extra + "}");
    }

    private int claimed(String who, int item) throws Exception {
        return JsonPath.read(text(claim(who, item, "").andExpect(status().isCreated())), "$.claim.id");
    }

    private ResultActions review(String who, int claim, String status) throws Exception {
        return send(who, patch("/api/claims/" + claim + "/status"), "{\"status\":\"" + status + "\"}");
    }

    // ---- The brief

    @Test
    void categoriesAndPlacesArePublic() throws Exception {
        read(null, "/api/categories").andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(11)));
        read(null, "/api/locations").andExpect(status().isOk()).andExpect(jsonPath("$[*].name", hasItems("Library", "Cafeteria", "Main Block", "Sports Complex")));
    }

    @Test
    void aReportIsOpenAndAppearsOnTheBoard() throws Exception {
        String posted = report(null, "FOUND", "KEYS", "Bunch of keys", library, today, ",\"status\":\"RETURNED\"");
        assertThat(JsonPath.<String>read(posted, "$.item.status")).isEqualTo("OPEN");
        read(null, "/api/items?type=FOUND&category=KEYS&locationId=" + library).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(JsonPath.<Integer>read(posted, "$.item.id"))).andExpect(jsonPath("$[0].details").value(nullValue()));
        read(null, "/api/items?type=LOST&category=KEYS").andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void mandatoryFieldsAreChecked() throws Exception {
        send(null, post("/api/items"), "{}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors", allOf(aMapWithSize(5), hasKey("reportType"), hasKey("itemName"), hasKey("category"), hasKey("locationId"), hasKey("eventDate"))));
        send(null, post("/api/items"), body("LOST", "KEYS", "Key", library, today.plusDays(1), "")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.eventDate").exists());
        send(null, post("/api/items"), body("LOST", "KEYS", "Key", 999999, today, "")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.locationId").exists());
        send(null, post("/api/items"), body("STOLEN", "KEYS", "Key", library, today, "")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.reportType").value(containsString("LOST, FOUND")));
        int item = found(null, "KEYS", "Bunch of keys", "");
        send(null, post("/api/items/" + item + "/claims"), "{}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.identifyingDetails").exists());
        send(null, post("/api/items/" + item + "/claims"), "{\"identifyingDetails\":\"Mine\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.claimantName").exists());
    }

    @Test
    void unknownIdsAre404() throws Exception {
        read(null, "/api/items/999999").andExpect(status().isNotFound());
        claim(null, 999999, "").andExpect(status().isNotFound());
        read("desk", "/api/items/999999/claims").andExpect(status().isNotFound());
        review("desk", 999999, "APPROVED").andExpect(status().isNotFound());
    }

    @Test
    void onlyFoundItemsCanBeClaimed() throws Exception {
        int lost = JsonPath.read(report(null, "LOST", "KEYS", "Keys", library, today, ""), "$.item.id");
        claim(null, lost, "").andExpect(status().isConflict());
    }

    @Test
    void approvingReturnsTheItemAndRejectsTheOthers() throws Exception {
        int item = found(null, "KEYS", "Bunch of keys", SECRET);
        int right = claimed("student", item);
        claimed(null, item);
        review("desk", right, "APPROVED").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("APPROVED")).andExpect(jsonPath("$.item.status").value("RETURNED"));
        read("desk", "/api/items/" + item + "/claims").andExpect(jsonPath("$[*].status", contains("APPROVED", "REJECTED")));
        read(null, "/api/items/" + item).andExpect(jsonPath("$.item.status").value("RETURNED")).andExpect(jsonPath("$.canClaim").value(false));
        claim("student2", item, "").andExpect(status().isConflict());
    }

    @Test
    void aDecisionIsFinal() throws Exception {
        int item = found(null, "KEYS", "Bunch of keys", "");
        int claim = claimed("student", item);
        review("desk", claim, "SUBMITTED").andExpect(status().isBadRequest());
        review("desk", claim, "REJECTED").andExpect(status().isOk()).andExpect(jsonPath("$.item.status").value("OPEN"));
        review("desk", claim, "APPROVED").andExpect(status().isConflict());
        claimed("student2", item); // still open for the real owner
    }

    // ---- Who may do and see what

    @Test
    void onlyTheDeskReviews() throws Exception {
        int item = found(null, "KEYS", "Bunch of keys", "");
        int claim = claimed("student", item);
        for (String url : List.of("/api/items/" + item + "/claims", "/api/desk", "/api/items/" + item + "/photo")) {
            read(null, url).andExpect(status().isUnauthorized());
            read("student", url).andExpect(status().isForbidden());
        }
        review("student", claim, "APPROVED").andExpect(status().isForbidden());
        review(null, claim, "APPROVED").andExpect(status().isUnauthorized());
        send("student", post("/api/claims/" + claim + "/handover"), "{\"code\":\"000000\"}").andExpect(status().isForbidden());
        send("student", post("/api/desk/items/" + item + "/received"), null).andExpect(status().isForbidden());
    }

    @Test
    void nobodyApprovesTheirOwnClaim() throws Exception {
        int claim = claimed("desk", found(null, "KEYS", "Bunch of keys", ""));
        review("desk", claim, "APPROVED").andExpect(status().isForbidden());
        review("desk2", claim, "APPROVED").andExpect(status().isOk());
    }

    @Test
    void thePrivateDetailNeverLeaves() throws Exception {
        int item = found("student", "KEYS", "Bunch of keys", SECRET + ",\"contact\":\"9123456789\"");
        int claim = claimed("student2", item);
        for (String url : List.of("/api/items", "/api/items/" + item, "/api/claims/mine", "/api/items/matches?type=LOST&category=KEYS&locationId=" + library + "&eventDate=" + today)) {
            assertThat(text(read("student2", url).andExpect(status().isOk()))).doesNotContain("torch", "9123456789", "LF-");
        }
        read("student", "/api/items/" + item).andExpect(jsonPath("$.item.details.privateDetail").value("Four keys and a red torch"));
        read("desk", "/api/items/" + item + "/claims").andExpect(jsonPath("$[0].id").value(claim)).andExpect(jsonPath("$[0].item.details.privateDetail").exists())
                .andExpect(jsonPath("$[0].item.details.reference").value(nullValue())).andExpect(jsonPath("$[0].reference").value(nullValue()));
    }

    @Test
    void aFoundPhoneSaysAlmostNothing() throws Exception {
        int item = found("student", "PHONE", "Samsung with cracked corner", ",\"description\":\"Clear cover\"");
        read(null, "/api/items/" + item).andExpect(jsonPath("$.item.itemName").value("Phone")).andExpect(jsonPath("$.item.description").value(nullValue()))
                .andExpect(jsonPath("$.item.limited").value(true)).andExpect(jsonPath("$.item.question").value(containsString("lock screen")));
        // Trying words must not give it away either
        read(null, "/api/items?search=samsung").andExpect(jsonPath("$[*].id", not(hasItem(item))));
        read(null, "/api/items?search=cover").andExpect(jsonPath("$[*].id", not(hasItem(item))));
        String matches = text(read(null, "/api/items/matches?type=LOST&category=PHONE&itemName=Samsung cracked&locationId=" + library + "&eventDate=" + today));
        assertThat(matches).contains("Same place").doesNotContain("amsung", "racked");
        read("student", "/api/items/" + item).andExpect(jsonPath("$.item.itemName").value("Samsung with cracked corner"));
    }

    @Test
    void theListingMayNotContainTheAnswer() throws Exception {
        send(null, post("/api/items"), body("FOUND", "BOTTLE", "Blue bottle", library, today, ",\"description\":\"Has a mountain sticker\",\"privateDetail\":\"Mountain sticker!\""))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.privateDetail").exists());
        send(null, post("/api/items"), body("FOUND", "BOTTLE", "Blue bottle", library, today, ",\"question\":\"Is there a dent?\",\"privateDetail\":\"A dent\""))
                .andExpect(status().isBadRequest());
        send(null, post("/api/items"), body("LOST", "BOTTLE", "Blue bottle", library, today, ",\"privateDetail\":\"A dent\"")).andExpect(status().isBadRequest());
    }

    @Test
    void searchTreatsPercentAsACharacter() throws Exception {
        int item = JsonPath.read(report(null, "LOST", "BOOK", "Get 100% in maths", library, today, ""), "$.item.id");
        report(null, "LOST", "BOOK", "Chemistry", library, today, "");
        send(null, get("/api/items").param("search", "0% in"), null).andExpect(jsonPath("$[*].id", contains(item)));
        send(null, get("/api/items").param("search", "%"), null).andExpect(jsonPath("$[*].id", contains(item)));
    }

    // ---- Claims

    @Test
    void oneTryPerPersonAndNotForTheFinder() throws Exception {
        int item = found("student", "KEYS", "Bunch of keys", "");
        claim("student", item, "").andExpect(status().isConflict());
        claimed("student2", item);
        claim("student2", item, "").andExpect(status().isConflict());
        read("student2", "/api/items/" + item).andExpect(jsonPath("$.canClaim").value(false));
        claimed(null, item);
        send(null, post("/api/items/" + item + "/claims"), "{\"claimantName\":\"R\",\"contact\":\"9000001002\",\"identifyingDetails\":\"Five keys\"}").andExpect(status().isConflict());
    }

    @Test
    void sendingTwiceStoresOnce() throws Exception {
        String key = ",\"clientKey\":\"phone-key-1\"";
        String first = report(null, "FOUND", "KEYS", "Keys", library, today, key);
        String again = text(send(null, post("/api/items"), body("FOUND", "KEYS", "Keys", library, today, key)).andExpect(status().isOk()));
        assertThat(JsonPath.<String>read(again, "$.reference")).isEqualTo(JsonPath.read(first, "$.reference"));
        int item = JsonPath.read(first, "$.item.id");
        claim("student", item, key).andExpect(status().isCreated());
        claim("student", item, key).andExpect(status().isOk());
        read("desk", "/api/items/" + item + "/claims").andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void thePickupCodeIsForTheClaimantAndTheItemIsHandedOverOnce() throws Exception {
        int item = found(null, "KEYS", "Bunch of keys", "");
        int claim = claimed("student", item);
        read("student", "/api/claims/mine").andExpect(jsonPath("$[0].pickupCode").value(nullValue()));
        review("desk", claim, "APPROVED").andExpect(jsonPath("$.pickupCode").value(nullValue()));
        String code = JsonPath.read(text(read("student", "/api/claims/mine")), "$[0].pickupCode");
        assertThat(code).matches("\\d{6}");
        read("desk", "/api/desk").andExpect(jsonPath("$.toHandOver[*].id", hasItem(claim)));

        String wrong = code.equals("000000") ? "000001" : "000000";
        send("desk", post("/api/claims/" + claim + "/handover"), "{\"code\":\"" + wrong + "\"}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.code").exists());
        send("desk", post("/api/claims/" + claim + "/handover"), "{\"code\":\"" + code.substring(0, 3) + " " + code.substring(3) + "\"}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.handedOverAt").exists());
        send("desk", post("/api/claims/" + claim + "/handover"), "{\"code\":\"" + code + "\"}").andExpect(status().isConflict());
        read("student", "/api/claims/mine").andExpect(jsonPath("$[0].pickupCode").value(nullValue()));
    }

    @Test
    void anApprovedClaimClosesTheClaimantsLostPost() throws Exception {
        String lost = report("student", "LOST", "KEYS", "My keys", library, today, "");
        int item = found(null, "KEYS", "Bunch of keys", "");
        claim("student", item, ",\"lostReference\":\"LF-NOTHERE\"").andExpect(status().isBadRequest());
        int claim = JsonPath.read(text(claim("student", item, ",\"lostReference\":\"" + JsonPath.read(lost, "$.reference") + "\"").andExpect(status().isCreated())), "$.claim.id");
        review("desk", claim, "APPROVED").andExpect(status().isOk());
        read(null, "/api/items/" + JsonPath.read(lost, "$.item.id")).andExpect(jsonPath("$.item.status").value("RETURNED"));
    }

    @Test
    void aGuestFollowsPostAndClaimWithReferences() throws Exception {
        String posted = report(null, "FOUND", "KEYS", "Bunch of keys", library, today, "");
        String post = JsonPath.read(posted, "$.reference");
        read(null, "/api/items/by-reference/" + post.toLowerCase()).andExpect(status().isOk()).andExpect(jsonPath("$.item.details").exists()).andExpect(jsonPath("$.canClose").value(true));
        String claim = JsonPath.read(text(claim(null, JsonPath.read(posted, "$.item.id"), "")), "$.reference");
        read(null, "/api/claims/by-reference/" + claim).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("SUBMITTED"));
        // A post made with an account is not opened by its reference alone
        String mine = JsonPath.read(report("student", "LOST", "KEYS", "Keys", library, today, ""), "$.reference");
        read(null, "/api/items/by-reference/" + mine).andExpect(status().isNotFound());
    }

    // ---- Closing, matches, photos, desk

    @Test
    void closingAPost() throws Exception {
        String posted = report(null, "LOST", "KEYS", "Keys", library, today, "");
        int lost = JsonPath.read(posted, "$.item.id");
        send(null, post("/api/items/" + lost + "/close"), null).andExpect(status().isForbidden());
        send("student", post("/api/items/" + lost + "/close"), null).andExpect(status().isForbidden());
        String withReference = "/api/items/" + lost + "/close?reference=" + JsonPath.read(posted, "$.reference");
        send(null, post(withReference), null).andExpect(status().isOk()).andExpect(jsonPath("$.item.status").value("RETURNED"));
        send(null, post(withReference), null).andExpect(status().isConflict());

        int found = found("student", "KEYS", "Keys", "");
        int claim = claimed("student2", found);
        send("student", post("/api/items/" + found + "/close"), null).andExpect(status().isConflict());
        review("desk", claim, "REJECTED");
        send("student", post("/api/items/" + found + "/close"), null).andExpect(status().isOk()).andExpect(jsonPath("$.item.status").value("WITHDRAWN"));
        read(null, "/api/items/" + found).andExpect(status().isNotFound());
        read(null, "/api/items").andExpect(jsonPath("$[*].id", not(hasItem(found))));
    }

    @Test
    void matchesSayWhy() throws Exception {
        int good = JsonPath.read(report(null, "FOUND", "BOTTLE", "Blue steel bottle", readingRoom, today, ",\"description\":\"Milton\""), "$.item.id");
        int otherKind = found(null, "KEYS", "Blue keys", "");
        int tooEarly = JsonPath.read(report(null, "FOUND", "BOTTLE", "Blue Milton bottle", library, today.minusDays(10), ""), "$.item.id");
        String lost = report(null, "LOST", "BOTTLE", "Milton bottle, blue", library, today.minusDays(1), "");
        assertThat(JsonPath.<Integer>read(lost, "$.matches[0].item.id")).isEqualTo(good);
        assertThat(JsonPath.<List<String>>read(lost, "$.matches[0].reasons")).containsExactly("Both say milton, blue", "Same building", "One day apart");
        assertThat(JsonPath.<List<Integer>>read(lost, "$.matches[*].item.id")).doesNotContain(otherKind, tooEarly);
        // and the other way round
        read(null, "/api/items/" + good).andExpect(jsonPath("$.matches[*].item.id", hasItem(JsonPath.<Integer>read(lost, "$.item.id"))));
        report(null, "LOST", "BOTTLE", "Pink glass flask", sports, today.minusDays(20), "");
        read(null, "/api/items/" + good).andExpect(jsonPath("$.matches", hasSize(1)));
    }

    private static byte[] picture(int width, int height, String format) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), format, out);
        return out.toByteArray();
    }

    private ResultActions photo(String who, String url, byte[] bytes) throws Exception {
        return send(who, put(url).contentType(MediaType.IMAGE_PNG).content(bytes), null);
    }

    @Test
    void onlyTheDeskSeesThePhotoAndItIsDeletedAtPickup() throws Exception {
        int item = found("student", "KEYS", "Bunch of keys", "");
        String url = "/api/items/" + item + "/photo";
        photo("student2", url, picture(10, 10, "png")).andExpect(status().isForbidden());
        photo(null, url, picture(10, 10, "png")).andExpect(status().isForbidden());
        photo("student", url, "not a picture".getBytes()).andExpect(status().isBadRequest());
        photo("student", url, new byte[6 * 1024 * 1024 + 1]).andExpect(status().isContentTooLarge());
        read("desk", url).andExpect(status().isNotFound());
        photo("student", url, picture(3200, 1000, "png")).andExpect(status().isNoContent());

        read("student", url).andExpect(status().isForbidden());
        byte[] stored = read("desk", url).andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(stored));
        assertThat(image.getWidth()).isEqualTo(1600);
        assertThat(image.getHeight()).isEqualTo(500);

        int claim = claimed("student2", item);
        review("desk", claim, "APPROVED");
        read("desk", url).andExpect(status().isOk());
        String code = JsonPath.read(text(read("student2", "/api/claims/mine")), "$[0].pickupCode");
        send("desk", post("/api/claims/" + claim + "/handover"), "{\"code\":\"" + code + "\"}").andExpect(status().isOk()).andExpect(jsonPath("$.item.details.hasPhoto").value(false));
        read("desk", url).andExpect(status().isNotFound());
    }

    @Test
    void theDeskSeesWhatNeedsAttention() throws Exception {
        int fresh = found(null, "KEYS", "Bunch of keys", "");
        int old = JsonPath.read(report(null, "FOUND", "BAG", "Old bag", library, today.minusDays(31), ""), "$.item.id");
        read("desk", "/api/desk").andExpect(jsonPath("$.notReceived[*].id", hasItems(fresh, old))).andExpect(jsonPath("$.waitingLong[*].id", not(hasItem(old))));
        send("desk", post("/api/desk/items/" + old + "/received"), null).andExpect(status().isOk()).andExpect(jsonPath("$.item.details.receivedAt").exists());
        send("desk", post("/api/desk/items/" + fresh + "/received"), null).andExpect(status().isOk());
        read("desk", "/api/desk").andExpect(jsonPath("$.waitingLong[*].id", hasItem(old))).andExpect(jsonPath("$.notReceived[*].id", not(hasItems(fresh))));
    }

    @Test
    void whatTheDeskReportsIsAlreadyAtTheDesk() throws Exception {
        int item = found("desk", "KEYS", "Bunch of keys", "");
        read("desk", "/api/items/" + item).andExpect(jsonPath("$.item.details.receivedAt").value(notNullValue()));
    }

    @Test
    void newAccountsAreMembers() throws Exception {
        String account = "{\"name\":\"Ravi\",\"email\":\" Ravi@Example.com \",\"password\":\"green12345\",\"contact\":\"9000000099\",\"role\":\"STAFF\"}";
        send(null, post("/api/auth/register"), account).andExpect(status().isCreated()).andExpect(jsonPath("$.user.role").value("MEMBER")).andExpect(jsonPath("$.user.email").value("ravi@example.com"));
        send(null, post("/api/auth/register"), account).andExpect(status().isConflict());
        send(null, post("/api/auth/login"), "{\"email\":\"ravi@example.com\",\"password\":\"wrong12345\"}").andExpect(status().isUnauthorized());
        read(null, "/api/items/mine").andExpect(status().isUnauthorized());
    }
}
