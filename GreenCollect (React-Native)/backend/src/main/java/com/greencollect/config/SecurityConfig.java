package com.greencollect.config;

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

import com.greencollect.security.JsonErrorHandlers;

/**
 * Looking at materials, booking and tracking a pickup work without an account, as in the brief.
 * Who may change one particular request depends on that request, so StatusService decides it.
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
                .requestMatchers(HttpMethod.POST, "/api/pickup-days/*/schedule").hasRole("COLLECTOR")
                .requestMatchers(HttpMethod.GET, "/api/pickup-days").authenticated()
                .requestMatchers("/api/pickup-days", "/api/pickup-days/**", "/api/collectors", "/api/society/**").hasRole("MANAGER")
                .requestMatchers("/api/collector/**", "/api/collections/*/weigh-in", "/api/collections/*/missed").hasRole("COLLECTOR")
                .requestMatchers("/api/me", "/api/me/**").authenticated()
                // A new endpoint is public unless it is added above
                .anyRequest().permitAll())
            .exceptionHandling(e -> e.authenticationEntryPoint(errors).accessDeniedHandler(errors))
            .oauth2ResourceServer(o -> o.authenticationEntryPoint(errors).accessDeniedHandler(errors)
                .jwt(j -> j.jwtAuthenticationConverter(roles())));
        return http.build();
    }

    // The token's "role" claim becomes ROLE_RESIDENT, ROLE_COLLECTOR or ROLE_MANAGER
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
