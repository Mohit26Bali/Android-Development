package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.entity.Order;
import com.quickcart.quickcart_backend.entity.OrderItem;
import com.quickcart.quickcart_backend.model.Product;
import com.quickcart.quickcart_backend.repository.OrderRepository;
import com.quickcart.quickcart_backend.repository.ProductRepository;
import com.quickcart.quickcart_backend.repository.UserRepository;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import tools.jackson.databind.JsonNode;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// The tools the assistant may use. They are READ-ONLY: they only look things
// up, they never change anything. Orders are always looked up for the
// logged-in customer (the email from the JWT), never for an id the model
// makes up, so one customer can never see another customer's orders.
@Component
public class ChatTools {

    private static final int MAX_RESULTS = 8;

    private final ProductRepository productRepository;
    private final ProductService productService;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;

    public ChatTools(ProductRepository productRepository,
                     ProductService productService,
                     OrderRepository orderRepository,
                     UserRepository userRepository) {
        this.productRepository = productRepository;
        this.productService = productService;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
    }

    // ---------- What we tell the model about the tools ----------

    public List<Map<String, Object>> definitions() {
        return List.of(
                tool("search_products",
                        "Search the QuickCart catalogue. All filters are optional.",
                        Map.of(
                                "query", prop("string", "Words from the product name or description, e.g. 'bluetooth speaker'"),
                                "category", prop("string", "One of: Smartphones, Laptops & PCs, Audio, Wearables, Home & Living, Accessories"),
                                "min_price", prop("number", "Lowest price in rupees (for \"above X\" or a range)"),
                                "max_price", prop("number", "Highest price in rupees (for \"below X\" or a range)"),
                                "availability", prop("string", "in_stock (default), out_of_stock, or any (both)")),
                        List.of()),
                tool("get_product_details",
                        "Get the full details and stock of one product by its id.",
                        Map.of("product_id", prop("integer", "The product id")),
                        List.of("product_id")),
                tool("get_my_orders",
                        "List the logged-in customer's recent orders, newest first.",
                        Map.of(),
                        List.of()),
                tool("get_order_details",
                        "Get the items, total, status and delivery address of one of the logged-in customer's orders.",
                        Map.of("order_id", prop("integer", "The order id")),
                        List.of("order_id")));
    }

    private static Map<String, Object> prop(String type, String description) {
        return Map.of("type", type, "description", description);
    }

    private static Map<String, Object> tool(String name, String description,
                                            Map<String, Object> properties,
                                            List<String> required) {
        Map<String, Object> parameters = new LinkedHashMap<>();
        parameters.put("type", "object");
        parameters.put("properties", properties);
        parameters.put("required", required);
        return Map.of("type", "function", "function", Map.of(
                "name", name,
                "description", description,
                "parameters", parameters));
    }

    // ---------- Running a tool ----------

    // Returns something that can be turned into JSON for the model
    @Transactional(readOnly = true)
    public Object run(String name, JsonNode args, String email) {
        return switch (name) {
            case "search_products" -> searchProducts(args);
            case "get_product_details" -> productDetails(args);
            case "get_my_orders" -> myOrders(email);
            case "get_order_details" -> orderDetails(args, email);
            default -> Map.of("error", "Unknown tool");
        };
    }

    private Object searchProducts(JsonNode args) {
        List<Product> all = productService.search(
                text(args, "query"),
                text(args, "category"),
                number(args, "min_price"),
                number(args, "max_price"),
                StockFilter.parse(text(args, "availability"), StockFilter.IN_STOCK));

        List<Map<String, Object>> found = new ArrayList<>();
        for (Product p : all) {
            if (found.size() >= MAX_RESULTS) break;
            found.add(summary(p));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("total_matches", all.size());
        result.put("products", found);
        return result;
    }

    private Object productDetails(JsonNode args) {
        long id = args.path("product_id").asLong(-1);
        return productRepository.findById(id)
                .<Object>map(p -> {
                    Map<String, Object> m = summary(p);
                    m.put("description", p.getDescription());
                    m.put("features", p.getFeatures());
                    return m;
                })
                .orElse(Map.of("error", "No product with that id"));
    }

    private static Map<String, Object> summary(Product p) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", p.getId());
        m.put("name", p.getName());
        m.put("category", p.getCategory());
        m.put("price_inr", p.getPrice());
        m.put("in_stock", p.getStockQuantity() > 0);
        m.put("units_left", p.getStockQuantity());
        m.put("image_url", p.getImageUrl());
        return m;
    }

    private Object myOrders(String email) {
        Long userId = userId(email);
        if (userId == null) return Map.of("error", "Customer not found");

        List<Map<String, Object>> orders = new ArrayList<>();
        for (Order o : orderRepository.findByUserIdOrderByOrderDateDesc(userId)) {
            if (orders.size() >= 10) break;
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("order_id", o.getId());
            m.put("date", o.getOrderDate().toLocalDate().toString());
            m.put("status", o.getStatus().name());
            m.put("total_inr", o.getTotalAmount());
            m.put("item_count", o.getItems().size());
            orders.add(m);
        }
        return Map.of("orders", orders);
    }

    private Object orderDetails(JsonNode args, String email) {
        Long userId = userId(email);
        long orderId = args.path("order_id").asLong(-1);
        if (userId == null) return Map.of("error", "Customer not found");

        // Looks only in THIS customer's orders
        return orderRepository.findByIdAndUserId(orderId, userId)
                .<Object>map(o -> {
                    List<Map<String, Object>> items = new ArrayList<>();
                    for (OrderItem i : o.getItems()) {
                        items.add(Map.of(
                                "name", i.getProductName(),
                                "quantity", i.getQuantity(),
                                "unit_price_inr", i.getUnitPrice(),
                                "subtotal_inr", i.getSubtotal()));
                    }
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("order_id", o.getId());
                    m.put("date", o.getOrderDate().toLocalDate().toString());
                    m.put("status", o.getStatus().name());
                    m.put("total_inr", o.getTotalAmount());
                    m.put("items", items);
                    m.put("deliver_to_city", o.getDeliveryCity());
                    return m;
                })
                .orElse(Map.of("error", "No order with that id for this customer"));
    }

    private Long userId(String email) {
        return userRepository.findByEmail(email).map(u -> u.getId()).orElse(null);
    }

    private static String text(JsonNode args, String field) {
        String v = args.path(field).asString("");
        return v.isBlank() ? null : v.trim();
    }

    private static BigDecimal number(JsonNode args, String field) {
        JsonNode n = args.path(field);
        return n.isNumber() ? n.decimalValue() : null;
    }
}
