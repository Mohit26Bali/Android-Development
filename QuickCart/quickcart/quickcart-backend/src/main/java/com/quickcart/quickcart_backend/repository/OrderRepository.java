package com.quickcart.quickcart_backend.repository;

import com.quickcart.quickcart_backend.entity.Order;
import com.quickcart.quickcart_backend.entity.OrderStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByUserIdOrderByOrderDateDesc(Long userId);

    List<Order> findAllByOrderByOrderDateDesc();

    // Locked while its status changes, so it cannot be cancelled twice at once
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") Long id);

    Optional<Order> findByIdAndUserId(Long orderId, Long userId);

    // A customer's unpaid online orders
    List<Order> findByUserIdAndStatusIn(Long userId, Collection<OrderStatus> statuses);

    // The latest unpaid order of a customer (waiting for payment, or failed and
    // waiting for a retry). There is normally at most one.
    Optional<Order> findFirstByUserIdAndStatusInOrderByOrderDateDesc(
            Long userId, Collection<OrderStatus> statuses);

    // ---------------- Analytics ----------------
    // These return only the date and the amount of each order, not whole orders.
    // AnalyticsService then drops each row into its day / week / month bucket.
    // Cancelled orders are left out, and the range is "from" (included) up to
    // "to" (not included), the same range AnalyticsPeriod gives us.

    // One row of the result: just the two values we need from an order
    interface OrderAmountRow {
        LocalDateTime getOrderDate();

        BigDecimal getTotalAmount();
    }

    // Orders of ONE customer (used by the customer charts)
    @Query("""
            select o.orderDate as orderDate, o.totalAmount as totalAmount
            from Order o
            where o.user.id = :userId
              and o.status not in :excluded
              and o.orderDate >= :from
              and o.orderDate < :to
            """)
    List<OrderAmountRow> findAmountsForUser(@Param("userId") Long userId,
                                            @Param("excluded") Collection<OrderStatus> excluded,
                                            @Param("from") LocalDateTime from,
                                            @Param("to") LocalDateTime to);

    // Orders of ALL customers (used by the admin charts)
    @Query("""
            select o.orderDate as orderDate, o.totalAmount as totalAmount
            from Order o
            where o.status <> :excluded
              and o.orderDate >= :from
              and o.orderDate < :to
            """)
    List<OrderAmountRow> findAmountsForAll(@Param("excluded") Collection<OrderStatus> excluded,
                                           @Param("from") LocalDateTime from,
                                           @Param("to") LocalDateTime to);

}
