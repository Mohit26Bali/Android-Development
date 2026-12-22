package com.quickcart.quickcart_backend.controller;

import com.quickcart.quickcart_backend.dto.ProductPatchRequest;
import com.quickcart.quickcart_backend.dto.ProductRequest;
import com.quickcart.quickcart_backend.dto.ProductResponse;
import com.quickcart.quickcart_backend.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService service;

    public ProductController(ProductService service) {
        this.service = service;
    }

    @GetMapping
    public List<ProductResponse> getAll() {
        return service.getAll();
    }

    // GET /api/products/search
    //   ?keyword=speaker&minPrice=1000&maxPrice=5000&availability=in_stock
    // Every parameter is optional. availability is any, in_stock (the default)
    // or out_of_stock. With no keyword you get all products that match the rest.
    @GetMapping("/search")
    public List<ProductResponse> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) java.math.BigDecimal minPrice,
            @RequestParam(required = false) java.math.BigDecimal maxPrice,
            @RequestParam(required = false) String availability) {
        return service.search(keyword, category, minPrice, maxPrice,
                        com.quickcart.quickcart_backend.service.StockFilter
                                .parse(availability,
                                        com.quickcart.quickcart_backend.service.StockFilter.IN_STOCK))
                .stream().map(ProductResponse::from).toList();
    }

    @GetMapping("/{id}")
    public ProductResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductResponse create(@Valid @RequestBody ProductRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public ProductResponse update(@PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        return service.update(id, request);
    }

   /*  @PatchMapping("/{id}")
    public ProductResponse patch(@PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        return service.update(id, request);
    }*/

    // PATCH /api/products/{id}: send only what should change
    @PatchMapping("/{id}")
    public ProductResponse patch(@PathVariable Long id,
                                 @Valid @RequestBody ProductPatchRequest request) {
        return service.patch(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
