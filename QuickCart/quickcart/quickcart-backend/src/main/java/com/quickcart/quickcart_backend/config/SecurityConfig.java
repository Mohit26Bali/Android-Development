package com.quickcart.quickcart_backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
            // Uses corsConfigurationSource() below, for the web app
            .cors(Customizer.withDefaults())

            .csrf(AbstractHttpConfigurer::disable)

            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS))

            .formLogin(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)

            .authorizeHttpRequests(auth -> auth
                // Public authentication endpoints
                .requestMatchers("/api/auth/**").permitAll()

                // Swagger documentation
                .requestMatchers(
                    "/swagger-ui.html",
                    "/swagger-ui/**",
                    "/v3/api-docs/**"
                ).permitAll()

                // The payment page opens in the phone's browser (no login there)
                // and Razorpay calls the webhook itself. The page holds only the
                // public key; the webhook is protected by its own signature.
                .requestMatchers("/pay/**", "/api/payments/webhook").permitAll()

                // Lets error responses (400, 409...) reach the caller
                .requestMatchers("/error").permitAll()

                .requestMatchers(HttpMethod.GET,
                    "/api/products", "/api/products/**"
                ).hasAnyRole("CUSTOMER", "ADMIN")

                // Only admins can change products
                .requestMatchers(HttpMethod.POST,
                    "/api/products", "/api/products/**"
                ).hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT,
                    "/api/products", "/api/products/**"
                ).hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH,
                    "/api/products", "/api/products/**"
                ).hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE,
                    "/api/products", "/api/products/**"
                ).hasRole("ADMIN")

                .requestMatchers("/api/cart/**").hasRole("CUSTOMER")

                // Settling a payment by hand: admins only (must come first)
                .requestMatchers("/api/payments/admin/**").hasRole("ADMIN")

                // Online payment: customers only
                .requestMatchers("/api/payments/**").hasRole("CUSTOMER")

                // Orders: a customer places and sees their own.
                // Admins manage all orders through /api/admin/orders
                .requestMatchers("/api/orders", "/api/orders/**")
                    .hasRole("CUSTOMER")
                .requestMatchers("/api/admin/**").hasRole("ADMIN")

                // Analytics: customer and admin charts are kept apart
                .requestMatchers("/api/analytics/customer/**").hasRole("CUSTOMER")
                .requestMatchers("/api/analytics/admin/**").hasRole("ADMIN")

                // Shop assistant: customers only
                .requestMatchers("/api/chat/**").hasRole("CUSTOMER")

                // A customer's own profile
                .requestMatchers("/api/customers/**").hasRole("CUSTOMER")

                // All remaining endpoints require authentication
                .anyRequest().authenticated()
            )

            // Validate JWT bearer tokens
            .oauth2ResourceServer(oauth2 ->
                oauth2.jwt(jwt ->
                    jwt.jwtAuthenticationConverter(roleConverter()))
            );

        return http.build();
    }

    // Browsers block calls to another origin (the web app runs on its own
    // port) unless the server allows it. Only pages on this computer are allowed.
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(List.of(
                "http://localhost:[*]", "http://127.0.0.1:[*]"));
        config.setAllowedMethods(List.of(
                "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }

    // Turns the token's "role" claim into ROLE_ADMIN / ROLE_CUSTOMER,
    // which is what hasRole() checks
    private JwtAuthenticationConverter roleConverter() {
        JwtGrantedAuthoritiesConverter authorities =
                new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName("role");
        authorities.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authorities);
        return converter;
    }

    // Used by AuthService to hash and check passwords
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
