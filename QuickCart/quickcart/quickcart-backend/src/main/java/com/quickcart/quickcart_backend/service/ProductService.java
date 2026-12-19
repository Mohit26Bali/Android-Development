package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.dto.ProductPatchRequest;
import com.quickcart.quickcart_backend.dto.ProductRequest;
import com.quickcart.quickcart_backend.dto.ProductResponse;
import com.quickcart.quickcart_backend.exception.ProductNotFoundException;
import com.quickcart.quickcart_backend.model.Product;
import com.quickcart.quickcart_backend.repository.CartItemRepository;
import com.quickcart.quickcart_backend.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class ProductService {

    private final ProductRepository repository;
    private final CartItemRepository cartItems;

    public ProductService(ProductRepository repository, CartItemRepository cartItems) {
        this.repository = repository;
        this.cartItems = cartItems;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getAll() {
        return repository.findAll().stream().map(ProductResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse getById(Long id) {
        return ProductResponse.from(find(id));
    }

    public ProductResponse create(ProductRequest request) {
        Product product = new Product(
                request.name(), request.price(), request.category(),
                request.description(), featuresOf(request));
        if (request.stockQuantity() != null) {
            product.setStockQuantity(request.stockQuantity());
        }
        if (request.imageUrl() != null) {
            product.setImageUrl(request.imageUrl());
        }
        return ProductResponse.from(repository.save(product));
    }

    public ProductResponse update(Long id, ProductRequest request) {
        Product product = findForUpdate(id);
        product.setName(request.name());
        product.setPrice(request.price());
        product.setCategory(request.category());
        product.setDescription(request.description());
        product.setFeatures(featuresOf(request));
        if (request.stockQuantity() != null) {
            product.setStockQuantity(request.stockQuantity());
        }
        if (request.imageUrl() != null) {
            product.setImageUrl(request.imageUrl());
        }
        return ProductResponse.from(repository.save(product));
    }

    // PATCH: change only the fields that were sent
    public ProductResponse patch(Long id, ProductPatchRequest request) {
        Product product = findForUpdate(id);
        if (request.name() != null) product.setName(request.name());
        if (request.price() != null) product.setPrice(request.price());
        if (request.category() != null) product.setCategory(request.category());
        if (request.description() != null) product.setDescription(request.description());
        if (request.features() != null) product.setFeatures(request.features());
        if (request.stockQuantity() != null) product.setStockQuantity(request.stockQuantity());
        if (request.imageUrl() != null) product.setImageUrl(request.imageUrl());
        return ProductResponse.from(product);
    }

    // Locked, so saving an edit cannot overwrite stock that an order is
    // deducting at the same moment
    private Product findForUpdate(Long id) {
        return repository.findByIdForUpdate(id).orElseThrow(() -> new ProductNotFoundException(id));
    }

    // A deleted product also leaves every customer's cart. Orders already placed
    // keep their own copy of the name and price, so they are not affected
    public void delete(Long id) {
        Product product = find(id);
        cartItems.deleteByProductId(id);
        repository.delete(product);
    }

    private Product find(Long id) {
        return repository.findById(id).orElseThrow(() -> new ProductNotFoundException(id));
    }

    private List<String> featuresOf(ProductRequest request) {
        return request.features() == null ? List.of() : request.features();
    }
}
