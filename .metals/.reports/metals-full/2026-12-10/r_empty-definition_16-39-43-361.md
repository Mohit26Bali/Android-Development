error id: file:///D:/Android%20Projects/QuickCart/quickcart/quickcart-backend/src/main/java/com/quickcart/quickcart_backend/config/SecurityConfig.java:
file:///D:/Android%20Projects/QuickCart/quickcart/quickcart-backend/src/main/java/com/quickcart/quickcart_backend/config/SecurityConfig.java
empty definition using pc, found symbol in pc: 
empty definition using semanticdb
empty definition using fallback
non-local guesses:

offset: 433
uri: file:///D:/Android%20Projects/QuickCart/quickcart/quickcart-backend/src/main/java/com/quickcart/quickcart_backend/config/SecurityConfig.java
text:
```scala
public 
package com.quickcart.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.@@security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http
            // REST APIs will use JWT, not browser sessions.
            .csrf(AbstractHttpConfigurer::disable)

            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            // Disable default browser authentication.
            .formLogin(AbstractHttpConfigurer::disable)
            .httpBasic(AbstractHttpConfigurer::disable)

            // Temporary: allow endpoints while building JWT.
            .authorizeHttpRequests(auth ->
                auth.anyRequest().permitAll()
            );

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
 {
  
}

```


#### Short summary: 

empty definition using pc, found symbol in pc: 