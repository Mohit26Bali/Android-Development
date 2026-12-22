package com.pantrypal.repository;

import com.pantrypal.entity.PantryItem;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PantryItemRepository extends JpaRepository<PantryItem, Long> {
    /** Everything expiring on or before the cutoff (this also returns already-expired items). Soonest first. */
    List<PantryItem> findByExpiryDateLessThanEqualOrderByExpiryDateAsc(LocalDate cutoff);
    List<PantryItem> findAllByOrderByNameAsc();
}
