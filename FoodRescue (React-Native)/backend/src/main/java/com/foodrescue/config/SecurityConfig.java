package com.foodrescue.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import com.foodrescue.security.JsonErrorHandlers;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    private final JsonErrorHandlers errorHandlers;

    public SecurityConfig(JsonErrorHandlers errorHandlers) {
        this.errorHandlers = errorHandlers;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(Customizer.withDefaults())          // uses CorsConfig
            .csrf(AbstractHttpConfigurer::disable)    // token API, no cookies
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .formLogin(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)
            .authorizeHttpRequests(auth -> auth
                // Public: login, register, Swagger, error responses
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                .requestMatchers("/error").permitAll()
                // Organisation list for the sign-up picker
                .requestMatchers(HttpMethod.GET, "/api/organisations").permitAll()

                // Photos are shown in the app's image views, which cannot send the login token
                .requestMatchers(HttpMethod.GET, "/api/donations/*/photo").permitAll()

                // Donors (and the operator) publish donations
                .requestMatchers(HttpMethod.POST, "/api/donations", "/api/donations/*/photo")
                    .hasAnyRole("DONOR", "OPERATOR")

                // Only the donor who made it (checked in the service) corrects or withdraws a donation
                .requestMatchers(HttpMethod.PUT, "/api/donations/*").hasAnyRole("DONOR", "OPERATOR")
                .requestMatchers(HttpMethod.PATCH, "/api/donations/*/withdraw").hasAnyRole("DONOR", "OPERATOR")

                // A donor sees their own donations and their status
                .requestMatchers(HttpMethod.GET, "/api/donations/mine").hasRole("DONOR")

                // The operator sees reserved donations waiting for pickup
                .requestMatchers(HttpMethod.GET, "/api/donations/reserved").hasRole("OPERATOR")

                // Only organisations reserve and see their reservations
                .requestMatchers(HttpMethod.POST, "/api/donations/*/reserve")
                    .hasRole("ORGANISATION")
                .requestMatchers("/api/reservations/**").hasRole("ORGANISATION")

                // Only the demo operator marks a donation completed
                .requestMatchers(HttpMethod.PATCH, "/api/donations/*/complete")
                    .hasRole("OPERATOR")

                // Everything else (browse, details): any logged-in user
                .anyRequest().authenticated())
            // 401 and 403 answered as JSON, also for bad or expired tokens
            .exceptionHandling(e -> e
                .authenticationEntryPoint(errorHandlers)
                .accessDeniedHandler(errorHandlers))
            .oauth2ResourceServer(o -> o
                .authenticationEntryPoint(errorHandlers)
                .accessDeniedHandler(errorHandlers)
                .jwt(j -> j.jwtAuthenticationConverter(roleConverter())));
        return http.build();
    }

    // Turns the token's "role" claim into ROLE_DONOR / ROLE_ORGANISATION / ROLE_OPERATOR
    private JwtAuthenticationConverter roleConverter() {
        JwtGrantedAuthoritiesConverter authorities = new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName("role");
        authorities.setAuthorityPrefix("ROLE_");
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authorities);
        return converter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
