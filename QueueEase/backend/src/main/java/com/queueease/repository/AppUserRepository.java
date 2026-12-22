package com.queueease.repository;

import com.queueease.entity.AppUser;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByMobile(String mobile);
    boolean existsByMobile(String mobile);
}
