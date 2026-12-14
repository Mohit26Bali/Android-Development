package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.dto.ProductRequest;
import com.quickcart.quickcart_backend.dto.ProductResponse;
import com.quickcart.quickcart_backend.exception.ProductNotFoundException;
import com.quickcart.quickcart_backend.model.Product;
import com.quickcart.quickcart_backend.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class ProductService {

    private final ProductRepository repository;

    public ProductService(ProductRepository repository) {
        this.repository = repository;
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
        return ProductResponse.from(repository.save(product));
    }

    public ProductResponse update(Long id, ProductRequest request) {
        Product product = find(id);
        product.setName(request.name());
        product.setPrice(request.price());
        product.setCategory(request.category());
        product.setDescription(request.description());
        product.setFeatures(featuresOf(request));
        if (request.stockQuantity() != null) {
            product.setStockQuantity(request.stockQuantity());
        }
        return ProductResponse.from(repository.save(product));
    }

    public void delete(Long id) {
        repository.delete(find(id));
    }

    private Product find(Long id) {
        return repository.findById(id).orElseThrow(() -> new ProductNotFoundException(id));
    }

    private List<String> featuresOf(ProductRequest request) {
        return request.features() == null ? List.of() : request.features();
    }
}
