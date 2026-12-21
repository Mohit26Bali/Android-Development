
package com.quickcart.quickcart_backend.config;

import com.quickcart.quickcart_backend.entity.Role;
import com.quickcart.quickcart_backend.entity.User;
import com.quickcart.quickcart_backend.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminBootstrap {

    @Bean
    @ConditionalOnProperty(
        name = "app.admin.bootstrap.enabled",
        havingValue = "true"
    )
    public ApplicationRunner createInitialAdmin(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${quickcart.admin.name}") String adminName,
            @Value("${quickcart.admin.email}") String adminEmail,
            @Value("${quickcart.admin.password}") String adminPassword) {

        return args -> {
            String email = adminEmail.trim().toLowerCase();

            if (adminName.isBlank() || email.isBlank()
                    || adminPassword.isBlank()) {
                throw new IllegalStateException(
                    "ADMIN bootstrap credentials must not be blank."
                );
            }

            var existingUser = userRepository.findByEmail(email);

            if (existingUser.isPresent()) {
                if (existingUser.get().getRole() == Role.ADMIN) {
                    System.out.println(
                        "Initial ADMIN account already exists. No changes made."
                    );
                    return;
                }

                throw new IllegalStateException(
                    "The bootstrap email belongs to a non-ADMIN user. "
                    + "Choose a different email."
                );
            }

            User admin = new User();
            admin.setName(adminName.trim());
            admin.setEmail(email);
            admin.setPassword(passwordEncoder.encode(adminPassword));
            admin.setRole(Role.ADMIN);
            admin.setEnabled(true);
            // The users table does not allow a missing address (same as AuthService)
            admin.setAddress("");

            userRepository.save(admin);

            System.out.println(
                "Initial ADMIN account created successfully."
            );
        };
    }
}
