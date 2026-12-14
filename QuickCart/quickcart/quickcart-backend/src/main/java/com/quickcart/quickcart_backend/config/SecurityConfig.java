
package com.quickcart.quickcart_backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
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

                // Orders: customers use their own, admins manage all
                .requestMatchers("/api/orders", "/api/orders/**")
                    .hasAnyRole("CUSTOMER", "ADMIN")
                .requestMatchers("/api/admin/**").hasRole("ADMIN")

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
