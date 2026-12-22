package com.pantrypal.service;

import com.pantrypal.dto.*;
import com.pantrypal.entity.ConsumptionLog;
import com.pantrypal.entity.PantryItem;
import com.pantrypal.exception.NotFoundException;
import com.pantrypal.repository.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class PantryService {
    private final PantryItemRepository repo;
    private final ShoppingItemRepository shoppingRepo;
    private final ConsumptionLogRepository logRepo;

    public PantryService(PantryItemRepository repo, ShoppingItemRepository shoppingRepo, ConsumptionLogRepository logRepo) {
        this.repo = repo;
        this.shoppingRepo = shoppingRepo;
        this.logRepo = logRepo;
    }

    @Transactional(readOnly = true)
    public List<PantryItemResponse> list() {
        return repo.findAllByOrderByNameAsc().stream().map(PantryItemResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public PantryItemResponse get(Long id) { return PantryItemResponse.from(find(id)); }

    public PantryItemResponse create(PantryItemRequest r) {
        PantryItem i = new PantryItem();
        apply(i, r);
        return PantryItemResponse.from(repo.save(i));
    }

    public PantryItemResponse update(Long id, PantryItemRequest r) {
        PantryItem i = find(id);
        apply(i, r);
        return PantryItemResponse.from(i); // managed entity: flushed on commit
    }

    /**
     * Documented choice: DELETE = "consumed". The row is removed permanently, but first we write a
     * ConsumptionLog entry so the app can show how much food was saved vs wasted.
     * "Saved" means it was still in date when the user finished/removed it.
     */
    public void delete(Long id) {
        PantryItem i = find(id);
        boolean expired = i.getExpiryDate() != null && i.getExpiryDate().isBefore(LocalDate.now());
        logRepo.save(new ConsumptionLog(i.getName(), i.getCategory(), !expired, LocalDateTime.now()));
        repo.delete(i);
    }

    /** Items expiring within `days` days, including already expired ones, soonest first. */
    @Transactional(readOnly = true)
    public List<PantryItemResponse> expiring(int days) {
        return repo.findByExpiryDateLessThanEqualOrderByExpiryDateAsc(LocalDate.now().plusDays(days))
                .stream().map(PantryItemResponse::from).toList();
    }

    /** Powers the dashboard. All counting happens here so the app never has to guess. */
    @Transactional(readOnly = true)
    public DashboardSummary summary() {
        List<PantryItemResponse> all = list();
        long soon = all.stream().filter(i -> "EXPIRING_SOON".equals(i.expiryStatus())).count();
        long expired = all.stream().filter(i -> "EXPIRED".equals(i.expiryStatus())).count();
        long low = all.stream().filter(PantryItemResponse::lowStock).count();
        return new DashboardSummary(all.size(), soon, expired, low,
                shoppingRepo.countByPurchasedFalse(),
                expiring(PantryItemResponse.EXPIRING_SOON_DAYS).stream().limit(5).toList());
    }

    @Transactional(readOnly = true)
    public PantryStats stats() {
        long saved = logRepo.countBySaved(true);
        long wasted = logRepo.countBySaved(false);
        long total = saved + wasted;
        return new PantryStats(logRepo.countByConsumedAtAfter(LocalDateTime.now().minusDays(7)), saved, wasted,
                total == 0 ? 0 : (int) Math.round(saved * 100.0 / total));
    }

    private void apply(PantryItem i, PantryItemRequest r) {
        i.setName(r.name().trim());
        i.setCategory(r.category() == null || r.category().isBlank() ? "Other" : r.category().trim());
        i.setQuantity(r.quantity());
        i.setUnit(r.unit().trim());
        i.setExpiryDate(r.expiryDate());
        i.setMinimumQuantity(r.minimumQuantity());
    }

    private PantryItem find(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Pantry item " + id + " not found"));
    }
}
