package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.dto.OrderItemResponse;
import com.quickcart.quickcart_backend.dto.OrderResponse;
import com.quickcart.quickcart_backend.dto.PlaceOrderRequest;

import com.quickcart.quickcart_backend.entity.Address;
import com.quickcart.quickcart_backend.entity.Cart;
import com.quickcart.quickcart_backend.entity.CartItem;
import com.quickcart.quickcart_backend.entity.Order;
import com.quickcart.quickcart_backend.entity.OrderItem;
import com.quickcart.quickcart_backend.entity.OrderStatus;
import com.quickcart.quickcart_backend.entity.Role;
import com.quickcart.quickcart_backend.entity.User;
import com.quickcart.quickcart_backend.model.Product;

import com.quickcart.quickcart_backend.repository.AddressRepository;
import com.quickcart.quickcart_backend.repository.CartRepository;
import com.quickcart.quickcart_backend.repository.OrderRepository;
import com.quickcart.quickcart_backend.repository.ProductRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import com.quickcart.quickcart_backend.repository.UserRepository;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;

// READ_COMMITTED: after waiting for a lock, a re-read must see what the other
// order just committed. MySQL's default would show the older value and could
// sell the same last unit twice
@Service
@Transactional(isolation = Isolation.READ_COMMITTED)
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final AddressRepository addressRepository;
    private final EntityManager entityManager;
    private final ApplicationEventPublisher eventPublisher;

    public OrderService(
            OrderRepository orderRepository,
            CartRepository cartRepository,
            UserRepository userRepository,
            ProductRepository productRepository,
            AddressRepository addressRepository,
            EntityManager entityManager,
            ApplicationEventPublisher eventPublisher) {

        this.productRepository = productRepository;
        this.addressRepository = addressRepository;
        this.entityManager = entityManager;
        this.eventPublisher = eventPublisher;
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
    }

    // Find customer using authenticated email
    private User getCustomer(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));

        if (user.getRole() != Role.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers can place orders");
        }

        return user;
    }

    // Convert Order entity into OrderResponse DTO
    private OrderResponse toOrderResponse(Order order) {

        List<OrderItemResponse> itemResponses =
                order.getItems().stream()
                        .map(item -> new OrderItemResponse(
                                item.getProductId(),
                                item.getProductName(),
                                item.getUnitPrice(),
                                item.getQuantity(),
                                item.getSubtotal()))
                        .toList();

        return new OrderResponse(
                order.getId(),
                order.getUser().getName(),
                order.getUser().getEmail(),
                order.getOrderDate(),
                order.getStatus(),
                order.getTotalAmount(),
                itemResponses,

                // The address as it was when the order was placed (empty on old orders)
                order.getRecipientName(),
                order.getDeliveryPhone(),
                order.getDeliveryAddressLine1(),
                order.getDeliveryAddressLine2(),
                order.getDeliveryCity(),
                order.getDeliveryState(),
                order.getDeliveryPinCode(),
                order.getDeliveryAddressType());
    }

    // Locks the product and reads its current stock
    private Product lockProduct(Long productId) {
        Product product = productRepository.findByIdForUpdate(productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "A product is no longer available"));
        // It may already be in memory with an older stock value
        entityManager.refresh(product, LockModeType.PESSIMISTIC_WRITE);
        return product;
    }

    // Puts the units of a cancelled order back on the shelf
    private void restoreStock(Order order) {
        if (!order.isStockDeducted()) {
            return;
        }
        order.getItems().stream()
                .sorted(Comparator.comparing(OrderItem::getProductId))
                .forEach(item -> {
                    // A product deleted since then has no stock to restore
                    if (productRepository.existsById(item.getProductId())) {
                        Product product = lockProduct(item.getProductId());
                        product.setStockQuantity(
                                product.getStockQuantity() + item.getQuantity());
                    }
                });
        order.setStockDeducted(false);
    }

    // The chosen delivery address must be one of this customer's own.
    // Someone else's address gets the same 404 as one that does not exist.
    // request may be null: then the customer's default address is used
    private Address resolveAddress(User user, PlaceOrderRequest request) {
        Long addressId = request == null ? null : request.addressId();

        return addressId != null
                ? addressRepository.findByIdAndUserId(addressId, user.getId())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Delivery address not found"))
                : addressRepository.findByUserIdAndDefaultAddressTrue(user.getId())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.BAD_REQUEST,
                                "Please add a delivery address before placing an order"));
    }

    // Saves a COPY of the address in the order. Editing or deleting the saved
    // address later never changes an order that is already placed
    private void copyAddress(Order order, Address address) {
        order.setRecipientName(address.getRecipientName());
        order.setDeliveryPhone(address.getPhoneNumber());
        order.setDeliveryAddressLine1(address.getAddressLine1());
        order.setDeliveryAddressLine2(address.getAddressLine2());
        order.setDeliveryCity(address.getCity());
        order.setDeliveryState(address.getState());
        order.setDeliveryPinCode(address.getPinCode());
        order.setDeliveryAddressType(address.getAddressType());
    }

    // PLACE ORDER
    // request may be null: then the customer's default address is used
    public OrderResponse placeOrder(String email, PlaceOrderRequest request) {

        // Step 1: Identify authenticated customer
        User user = getCustomer(email);

        // Step 1b: The chosen delivery address must be one of this customer's own
        Address address = resolveAddress(user, request);

        // Step 2: Retrieve customer's cart. A customer who never added
        // anything has no cart yet, which is the same as an empty one.
        Cart cart = cartRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Cannot place an order with an empty cart"));

        // Step 3: Validate cart
        if (cart.getItems().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot place an order with an empty cart");
        }

        // An unpaid online order owns this cart: pay for it or cancel it first,
        // or the same items could be sold twice
        if (orderRepository.findFirstByUserIdAndStatusInOrderByOrderDateDesc(
                user.getId(),
                List.of(OrderStatus.PENDING_PAYMENT, OrderStatus.PAYMENT_FAILED))
                .isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An order is waiting for payment. Pay for it or cancel it first.");
        }

        // Step 4: Create a new order
        Order order = new Order(user);

        // Save a COPY of the address in the order
        copyAddress(order, address);

        // Step 5: for each cart item, lock the product, check and deduct
        // stock, and copy its current name and price. Products are locked in
        // id order so two orders cannot deadlock. Any failure rolls back all
        List<CartItem> cartItems = cart.getItems().stream()
                .sorted(Comparator.comparing(item -> item.getProduct().getId()))
                .toList();

        for (CartItem cartItem : cartItems) {

            Product product = lockProduct(cartItem.getProduct().getId());
            int quantity = cartItem.getQuantity();

            if (quantity > product.getStockQuantity()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Insufficient stock for " + product.getName()
                                + ". Available: " + product.getStockQuantity()
                                + ", Requested: " + quantity);
            }
            product.setStockQuantity(product.getStockQuantity() - quantity);

            order.addItem(new OrderItem(
                    product.getId(),
                    product.getName(),
                    product.getPrice(),
                    quantity));
        }
        order.setStockDeducted(true);

        // Step 6: Calculate order total
        order.calculateTotal();

        // Step 7: Save order and order items
        Order savedOrder = orderRepository.save(order);

        // Step 8: Clear customer's cart (same transaction as the order)
        cart.getItems().clear();

        cartRepository.save(cart);

        // Tell the customer (sent only after this transaction is saved)
        eventPublisher.publishEvent(new OrderStatusChangedEvent(
                user.getId(), savedOrder.getId(), OrderStatus.PLACED));

        // Step 9: Convert saved entity into response DTO
        return toOrderResponse(savedOrder);
    }

    // ONLINE PAYMENT, step 1: get the order that the customer is about to pay.
    // The stock is only CHECKED, not taken, and the cart is kept. Both happen
    // later, in confirmPaidOrder, once the payment is verified.
    //
    // One checkout makes ONE order. Pressing "Pay online" again (after a failed
    // or abandoned payment) gives back the SAME order, ready for another
    // payment attempt. The cart is locked in the meantime (see CartService),
    // so the order always matches the cart.
    public Order createPendingOrder(String email, PlaceOrderRequest request) {

        User user = getCustomer(email);

        // Lock the cart so two checkouts of this customer cannot overlap
        Cart cart = cartRepository.findByUserIdForUpdate(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Cannot place an order with an empty cart"));

        if (cart.getItems().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot place an order with an empty cart");
        }

        List<OrderStatus> unpaid =
                List.of(OrderStatus.PENDING_PAYMENT, OrderStatus.PAYMENT_FAILED);

        // Is there already an order waiting for payment? Then pay for that one.
        Order reused = null;
        Order latest = orderRepository
                .findFirstByUserIdAndStatusInOrderByOrderDateDesc(user.getId(), unpaid)
                .flatMap(o -> orderRepository.findByIdForUpdate(o.getId()))
                .orElse(null);

        if (latest != null && latest.getStatus().isUnpaid()) {
            if (sameAsCart(latest, cart)) {
                reused = latest;
            } else {
                // The cart no longer matches (it was emptied by another route,
                // for example). That order can never be paid correctly.
                latest.setStatus(OrderStatus.CANCELLED);
            }
        }

        // Any other unpaid order (left from older versions) is dropped.
        // None of them ever took stock, so there is nothing to give back.
        for (Order old : orderRepository.findByUserIdAndStatusIn(user.getId(), unpaid)) {
            if (reused == null || !old.getId().equals(reused.getId())) {
                old.setStatus(OrderStatus.CANCELLED);
            }
        }

        // The stock is checked again every time, under a lock
        List<CartItem> cartItems = cart.getItems().stream()
                .sorted(Comparator.comparing(item -> item.getProduct().getId()))
                .toList();

        List<Product> locked = new java.util.ArrayList<>();
        for (CartItem cartItem : cartItems) {
            Product product = lockProduct(cartItem.getProduct().getId());
            if (cartItem.getQuantity() > product.getStockQuantity()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Insufficient stock for " + product.getName()
                                + ". Available: " + product.getStockQuantity()
                                + ", Requested: " + cartItem.getQuantity());
            }
            locked.add(product);
        }

        if (reused != null) {
            // A retry: the same order, ready for another payment attempt.
            // A different delivery address may have been chosen meanwhile.
            if (request != null && request.addressId() != null) {
                copyAddress(reused, resolveAddress(user, request));
            }
            reused.setStatus(OrderStatus.PENDING_PAYMENT);
            return reused;
        }

        // First checkout: a new order from the cart
        Order order = new Order(user);
        order.setStatus(OrderStatus.PENDING_PAYMENT);
        copyAddress(order, resolveAddress(user, request));

        for (int i = 0; i < cartItems.size(); i++) {
            Product product = locked.get(i);
            order.addItem(new OrderItem(
                    product.getId(),
                    product.getName(),
                    product.getPrice(),
                    cartItems.get(i).getQuantity()));
        }

        order.calculateTotal();
        return orderRepository.save(order);
    }

    // Do the order's items match the cart exactly (same products, same amounts)?
    private boolean sameAsCart(Order order, Cart cart) {
        java.util.Map<Long, Integer> inCart = new java.util.HashMap<>();
        for (CartItem item : cart.getItems()) {
            inCart.merge(item.getProduct().getId(), item.getQuantity(), Integer::sum);
        }
        java.util.Map<Long, Integer> inOrder = new java.util.HashMap<>();
        for (OrderItem item : order.getItems()) {
            inOrder.merge(item.getProductId(), item.getQuantity(), Integer::sum);
        }
        return inCart.equals(inOrder);
    }

    // ONLINE PAYMENT, step 3: the payment is verified. Now the order becomes
    // real: take the stock, empty the cart and tell the customer.
    // Safe to call twice: a second call changes nothing.
    public void confirmPaidOrder(Long orderId) {

        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        // Already confirmed (or later), or cancelled on purpose: nothing to do
        if (!order.getStatus().isUnpaid()) {
            return;
        }

        // The stock may have run out while the customer was paying
        List<OrderItem> items = order.getItems().stream()
                .sorted(Comparator.comparing(OrderItem::getProductId))
                .toList();

        boolean allAvailable = true;
        for (OrderItem item : items) {
            Product product = productRepository
                    .findByIdForUpdate(item.getProductId()).orElse(null);
            if (product == null) {
                allAvailable = false;
                break;
            }
            entityManager.refresh(product, LockModeType.PESSIMISTIC_WRITE);
            if (product.getStockQuantity() < item.getQuantity()) {
                allAvailable = false;
                break;
            }
        }

        if (!allAvailable) {
            // Paid, but we cannot deliver: cancel. The money must be refunded
            order.setStatus(OrderStatus.CANCELLED);
            return;
        }

        for (OrderItem item : items) {
            Product product = lockProduct(item.getProductId());
            product.setStockQuantity(product.getStockQuantity() - item.getQuantity());
        }
        order.setStockDeducted(true);
        order.setStatus(OrderStatus.CONFIRMED);

        cartRepository.findByUserId(order.getUser().getId()).ifPresent(cart -> {
            cart.getItems().clear();
            cartRepository.save(cart);
        });

        eventPublisher.publishEvent(new OrderStatusChangedEvent(
                order.getUser().getId(), order.getId(), OrderStatus.CONFIRMED));
    }

    // ORDER HISTORY: the customer's own orders, newest first
    @Transactional(readOnly = true)
    public List<OrderResponse> getMyOrders(String email) {

        User user = getCustomer(email);

        return orderRepository
                .findByUserIdOrderByOrderDateDesc(user.getId())
                .stream()
                .map(this::toOrderResponse)
                .toList();
    }

    // ORDER DETAILS: a customer sees only their own orders,
    // an admin can see any order
    @Transactional(readOnly = true)
    public OrderResponse getOrder(String email, Long orderId) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));

        Order order = user.getRole() == Role.ADMIN
                ? orderRepository.findById(orderId).orElse(null)
                : orderRepository.findByIdAndUserId(orderId, user.getId())
                        .orElse(null);

        if (order == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Order not found");
        }

        return toOrderResponse(order);
    }

    // CANCEL: a customer may cancel their own order until it is confirmed
    public OrderResponse cancelOrder(String email, Long orderId) {

        User user = getCustomer(email);

        Order order = orderRepository.findByIdForUpdate(orderId)
                .filter(o -> o.getUser().getId().equals(user.getId()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        if (order.getStatus() != OrderStatus.PLACED
                && !order.getStatus().isUnpaid()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only orders that have not been confirmed can be cancelled");
        }

        order.setStatus(OrderStatus.CANCELLED);
        restoreStock(order);

        return toOrderResponse(order);
    }

    // ADMIN: every order, newest first
    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders() {

        return orderRepository.findAllByOrderByOrderDateDesc()
                .stream()
                .map(this::toOrderResponse)
                .toList();
    }

    // ADMIN: move an order along its lifecycle
    public OrderResponse updateStatus(Long orderId, OrderStatus next) {

        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        // An unpaid online order can only be paid (verified by the server)
        // or cancelled. An admin cannot mark it confirmed by hand.
        if (order.getStatus().isUnpaid() && next != OrderStatus.CANCELLED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This order is still waiting for payment");
        }

        if (!order.getStatus().canMoveTo(next)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An order that is " + order.getStatus()
                            + " cannot become " + next);
        }

        order.setStatus(next);
        if (next == OrderStatus.CANCELLED) {
            restoreStock(order);
        }

        // Tell the customer (sent only after this transaction is saved)
        eventPublisher.publishEvent(new OrderStatusChangedEvent(
                order.getUser().getId(), order.getId(), next));

        return toOrderResponse(order);
    }
}
