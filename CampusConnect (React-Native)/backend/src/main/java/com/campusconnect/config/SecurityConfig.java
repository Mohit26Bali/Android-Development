package com.campusconnect.config;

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
import org.springframework.security.web.SecurityFilterChain;

import com.campusconnect.security.JsonErrorHandlers;

/**
 * Looking at the board, reporting and claiming work without an account, as in the brief.
 * Who may change one particular item depends on that item, so the services decide it.
 */
@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JsonErrorHandlers errors) throws Exception {
        http
            .cors(Customizer.withDefaults())       // uses WebConfig
            .csrf(AbstractHttpConfigurer::disable) // tokens, no cookies
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .formLogin(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/desk", "/api/desk/**", "/api/claims/*/status", "/api/claims/*/handover").hasRole("STAFF")
                .requestMatchers(HttpMethod.GET, "/api/items/*/claims", "/api/items/*/photo").hasRole("STAFF")
                .requestMatchers("/api/items/mine", "/api/claims/mine").authenticated()
                .requestMatchers("/api/me", "/api/me/**").authenticated()
                // A new endpoint is public unless it is added above
                .anyRequest().permitAll())
            .exceptionHandling(e -> e.authenticationEntryPoint(errors).accessDeniedHandler(errors))
            .oauth2ResourceServer(o -> o.authenticationEntryPoint(errors).accessDeniedHandler(errors)
                .jwt(j -> j.jwtAuthenticationConverter(roles())));
        return http.build();
    }

    // The token's "role" claim becomes ROLE_MEMBER or ROLE_STAFF
    private static JwtAuthenticationConverter roles() {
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
