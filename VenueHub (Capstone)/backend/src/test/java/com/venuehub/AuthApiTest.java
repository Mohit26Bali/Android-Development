package com.venuehub;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import com.venuehub.entity.AppUser;
import com.venuehub.entity.Role;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** VH-01: sign in, the roles, and the protection of every endpoint. (Spec: authentication and authorization tests.) */
class AuthApiTest extends ApiTestSupport {

    @Test
    @DisplayName("a valid login returns a token, the name and the role")
    void validLogin() throws Exception {
        AppUser user = makeUser(Role.MEMBER);
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + user.getEmail() + "\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.role").value("MEMBER"))
                .andExpect(jsonPath("$.name").value(user.getName()));
    }

    @Test
    @DisplayName("a wrong password is 401 and names the password field")
    void wrongPassword() throws Exception {
        AppUser user = makeUser(Role.MEMBER);
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + user.getEmail() + "\",\"password\":\"Wrong@12345\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test
    @DisplayName("an unknown email is 401 and names the email field")
    void unknownEmail() throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"nobody@test.venuehub\",\"password\":\"" + PASSWORD + "\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.fieldErrors.email").exists());
    }

    @Test
    @DisplayName("protected endpoints reject a missing or a garbage token")
    void protectedEndpoints() throws Exception {
        mvc.perform(get("/api/v1/facilities")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/reservations/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/facilities").header("Authorization", "Bearer not.a.token")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/reservations").contentType(MediaType.APPLICATION_JSON).content("{\"slotId\":1}")).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("a member cannot use administrator endpoints (403), an administrator can")
    void rolesAreEnforced() throws Exception {
        String member = memberToken();
        String admin = adminToken();
        mvc.perform(authed(get("/api/v1/admin/reservations"), member)).andExpect(status().isForbidden());
        mvc.perform(authed(get("/api/v1/admin/analytics"), member)).andExpect(status().isForbidden());
        mvc.perform(authed(get("/api/v1/admin/reservations"), admin)).andExpect(status().isOk());
    }

    @Test
    @DisplayName("an administrator cannot book (only members book): 403")
    void adminCannotBook() throws Exception {
        String admin = adminToken();
        mvc.perform(authed(get("/api/v1/reservations/me"), admin)).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("sign-up always makes a Member, even if the request asks for ADMIN")
    void registerMakesMember() throws Exception {
        int n = unique();
        mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"New Person\",\"email\":\"new" + n + "@test.venuehub\",\"password\":\"Strong@123\",\"role\":\"ADMIN\"}"))
                .andExpect(status().is2xxSuccessful())
                .andExpect(jsonPath("$.role").value("MEMBER"));
        assertThat(users.findByEmailIgnoreCase("new" + n + "@test.venuehub")).get().extracting(AppUser::getRole).isEqualTo(Role.MEMBER);
    }

    @Test
    @DisplayName("a weak password or a bad email is a 400 and nothing is saved")
    void registerValidation() throws Exception {
        int n = unique();
        mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Weak One\",\"email\":\"weak" + n + "@test.venuehub\",\"password\":\"password\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
        mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Bad Mail\",\"email\":\"not-an-email\",\"password\":\"Strong@123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").exists());
        assertThat(users.existsByEmailIgnoreCase("weak" + n + "@test.venuehub")).isFalse();
    }

    @Test
    @DisplayName("the same email cannot sign up twice")
    void duplicateEmail() throws Exception {
        int n = unique();
        String body = "{\"name\":\"Twice\",\"email\":\"twice" + n + "@test.venuehub\",\"password\":\"Strong@123\"}";
        mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().is2xxSuccessful());
        mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().is4xxClientError());
    }

    @Test
    @DisplayName("the assistant needs a member, and says plainly when no key is configured (503)")
    void assistantAccess() throws Exception {
        String member = memberToken();
        String admin = adminToken();
        mvc.perform(post("/api/v1/chat").contentType(MediaType.APPLICATION_JSON).content("{\"message\":\"hi\"}")).andExpect(status().isUnauthorized());
        mvc.perform(json(authed(post("/api/v1/chat"), admin), "{\"message\":\"hi\"}")).andExpect(status().isForbidden());
        mvc.perform(json(authed(post("/api/v1/chat"), member), "{\"message\":\"hi\"}")).andExpect(status().isServiceUnavailable());
        mvc.perform(json(authed(post("/api/v1/chat"), member), "{\"message\":\"\"}")).andExpect(status().isBadRequest());
    }
}
