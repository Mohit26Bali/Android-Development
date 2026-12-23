package com.quickcart.quickcart_backend.repository;

import com.quickcart.quickcart_backend.entity.OrderItem;
import com.quickcart.quickcart_backend.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    List<OrderItem> findByOrderId(Long orderId);

    // ---------------- Analytics ----------------
    // Money spent per product category by ONE customer (the customer pie chart).
    // order_items has no category column, so we look it up in products.
    // "left join" keeps items whose product was deleted; those are grouped
    // under "Deleted product". Cancelled and unpaid orders are left out.

    // One row of the result: a category, how much was spent, in how many orders
    interface CategoryTotalRow {
        String getCategory();

        BigDecimal getAmount();

        Long getOrders();
    }

    @Query("""
            select case when p.id is null then 'Deleted product'
                        else coalesce(p.category, 'Uncategorized') end as category,
                   sum(i.subtotal) as amount,
                   count(distinct o.id) as orders
            from OrderItem i
            join i.order o
            left join Product p on p.id = i.productId
            where o.user.id = :userId
              and o.status not in :excluded
              and o.orderDate >= :from
              and o.orderDate < :to
            group by case when p.id is null then 'Deleted product'
                          else coalesce(p.category, 'Uncategorized') end
            order by sum(i.subtotal) desc
            """)
    List<CategoryTotalRow> findCategoryTotalsForUser(@Param("userId") Long userId,
                                                     @Param("excluded") Collection<OrderStatus> excluded,
                                                     @Param("from") LocalDateTime from,
                                                     @Param("to") LocalDateTime to);

}
