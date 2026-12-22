package com.queueease.repository;

import com.queueease.entity.ServiceProvider;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServiceProviderRepository extends JpaRepository<ServiceProvider, Long> {
    List<ServiceProvider> findByActiveTrueOrderByNameAsc();
    List<ServiceProvider> findByActiveTrueAndCategoryIgnoreCaseOrderByNameAsc(String category);
}
