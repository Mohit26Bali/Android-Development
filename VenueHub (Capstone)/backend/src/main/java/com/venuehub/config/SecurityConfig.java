package com.venuehub.config;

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
import com.venuehub.security.JsonErrorHandlers;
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
                // Public: login, health check, Swagger, error responses
                .requestMatchers("/api/v1/auth/**", "/api/v1/health").permitAll()
                .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                .requestMatchers("/error").permitAll()

                // Payment: the checkout page (a plain browser tab) and its result call carry no login token; the provider's
                // signature protects the result call (see PaymentService.verify)
                .requestMatchers(HttpMethod.GET, "/pay/*").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/payments/verify").permitAll()

                // Facility photos are shown in image views, which cannot send the login token
                .requestMatchers(HttpMethod.GET, "/api/v1/facilities/*/photo", "/api/v1/facilities/*/gallery/*").permitAll()

                // Only administrators block time, make slots and see everyone's reservations
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")

                // Only members book, see their own reservations and cancel them
                .requestMatchers("/api/v1/reservations/**").hasRole("MEMBER")

                // Only members write or delete their own review; reading reviews is open to any logged-in user
                .requestMatchers(HttpMethod.PUT, "/api/v1/facilities/*/reviews").hasRole("MEMBER")
                .requestMatchers(HttpMethod.DELETE, "/api/v1/facilities/*/reviews").hasRole("MEMBER")

                // The chat assistant answers members only (it reads THEIR bookings)
                .requestMatchers("/api/v1/chat").hasRole("MEMBER")

                // Everything else (facilities and availability): any logged-in user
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

    // Turns the token's "role" claim into ROLE_MEMBER / ROLE_ADMIN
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
