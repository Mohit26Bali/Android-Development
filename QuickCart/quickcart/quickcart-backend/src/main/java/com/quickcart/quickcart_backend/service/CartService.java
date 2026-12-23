package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.dto.CartItemResponse;
import com.quickcart.quickcart_backend.dto.CartResponse;
import com.quickcart.quickcart_backend.entity.Cart;
import com.quickcart.quickcart_backend.entity.CartItem;
import com.quickcart.quickcart_backend.entity.OrderStatus;
import com.quickcart.quickcart_backend.entity.Role;
import com.quickcart.quickcart_backend.entity.User;
import com.quickcart.quickcart_backend.model.Product;
import com.quickcart.quickcart_backend.repository.CartItemRepository;
import com.quickcart.quickcart_backend.repository.CartRepository;
import com.quickcart.quickcart_backend.repository.OrderRepository;
import com.quickcart.quickcart_backend.repository.ProductRepository;
import com.quickcart.quickcart_backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Service
@Transactional
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    public CartService(
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            ProductRepository productRepository,
            UserRepository userRepository,
            OrderRepository orderRepository) {

        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    private User getCustomer(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        if (user.getRole() != Role.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers can access shopping carts");
        }

        return user;
    }

    private Cart getOrCreateCart(User user) {

        return cartRepository.findByUserId(user.getId())
                .orElseGet(() -> cartRepository.save(new Cart(user)));
    }

    // The order this customer still has to pay for, if any
    private Long unpaidOrderId(Long userId) {
        return orderRepository
                .findFirstByUserIdAndStatusInOrderByOrderDateDesc(
                        userId,
                        List.of(OrderStatus.PENDING_PAYMENT, OrderStatus.PAYMENT_FAILED))
                .map(order -> order.getId())
                .orElse(null);
    }

    // Used by every change to the cart. Locks the cart, and refuses while an
    // online order is waiting for payment (or for a retry): the payment must
    // match what the customer saw, so the cart stays as it is until the
    // customer pays, or cancels that order.
    private Cart getCartForModification(User user) {

        getOrCreateCart(user);

        Cart cart = cartRepository.findByUserIdForUpdate(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Shopping cart not found"));

        if (unpaidOrderId(user.getId()) != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Your cart is locked while an order is waiting for payment. "
                            + "Pay for that order or cancel it first.");
        }

        return cart;
    }

    // Mapped here, inside the transaction, while lazy relations can still load
    private CartResponse toCartResponse(Cart cart) {

        List<CartItemResponse> items = cart.getItems().stream()
                .map(item -> new CartItemResponse(
                        item.getId(),
                        item.getProduct().getId(),
                        item.getProduct().getName(),
                        item.getProduct().getPrice(),
                        item.getQuantity(),
                        item.getSubtotal()))
                .toList();

        BigDecimal totalAmount = items.stream()
                .map(CartItemResponse::subtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        int totalItems = items.stream()
                .mapToInt(CartItemResponse::quantity)
                .sum();

        return new CartResponse(cart.getId(), items, totalAmount, totalItems,
                unpaidOrderId(cart.getUser().getId()));
    }

    public CartResponse getCart(String email) {

        User user = getCustomer(email);

        return toCartResponse(getOrCreateCart(user));
    }

    // A cart does not reserve stock; this only stops asking for more than exists
    private void validateStock(Product product, int requested) {
        if (requested > product.getStockQuantity()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Insufficient stock for " + product.getName()
                            + ". Available: " + product.getStockQuantity()
                            + ", Requested: " + requested);
        }
    }

    public CartResponse addItem(String email, Long productId, int quantity) {

        if (quantity <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Quantity must be greater than zero");
        }

        User user = getCustomer(email);
        Cart cart = getCartForModification(user);

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Product not found"));

        CartItem existingItem = cart.getItems().stream()
                .filter(item -> item.getProduct().getId().equals(productId))
                .findFirst()
                .orElse(null);

        // Check what the cart would hold in total, not just this request
        validateStock(product, existingItem == null
                ? quantity
                : existingItem.getQuantity() + quantity);

        if (existingItem != null) {
            existingItem.setQuantity(existingItem.getQuantity() + quantity);
        } else {
            CartItem newItem = new CartItem(product, quantity);
            cart.addItem(newItem);
            // Saving the item itself gives it an id for the response.
            // Saving the whole cart here would insert it twice.
            cartItemRepository.save(newItem);
        }

        return toCartResponse(cart);
    }

    public CartResponse updateItem(
            String email, Long itemId, int quantity) {

        if (quantity <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Quantity must be greater than zero");
        }

        User user = getCustomer(email);
        Cart cart = getCartForModification(user);

        CartItem item = cartItemRepository
                .findByIdAndCartId(itemId, cart.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cart item not found"));

        validateStock(item.getProduct(), quantity);

        item.setQuantity(quantity);

        return toCartResponse(cart);
    }

    public CartResponse removeItem(String email, Long itemId) {

        User user = getCustomer(email);
        Cart cart = getCartForModification(user);

        CartItem item = cartItemRepository
                .findByIdAndCartId(itemId, cart.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Cart item not found"));

        cart.removeItem(item);

        return toCartResponse(cart);
    }

    public CartResponse clearCart(String email) {

        User user = getCustomer(email);
        Cart cart = getCartForModification(user);

        cart.getItems().clear();

        return toCartResponse(cart);
    }
}
