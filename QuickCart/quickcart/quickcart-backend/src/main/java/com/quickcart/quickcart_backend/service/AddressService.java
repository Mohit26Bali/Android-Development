package com.quickcart.quickcart_backend.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.quickcart.quickcart_backend.dto.AddressRequest;
import com.quickcart.quickcart_backend.dto.AddressResponse;
import com.quickcart.quickcart_backend.entity.Address;
import com.quickcart.quickcart_backend.entity.Role;
import com.quickcart.quickcart_backend.entity.User;
import com.quickcart.quickcart_backend.repository.AddressRepository;
import com.quickcart.quickcart_backend.repository.UserRepository;

/**
 * A customer's delivery addresses. The rules:
 *  - a customer can reach only their own addresses
 *  - the first address saved becomes the default
 *  - there is at most one default address per customer
 *  - deleting the default makes another address the default
 *  - editing the default address never takes the default away
 */
@Service
public class AddressService {

    private final AddressRepository addressRepository;
    private final UserRepository userRepository;

    public AddressService(
            AddressRepository addressRepository,
            UserRepository userRepository) {
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
    }

    private User getCustomer(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Customer not found"));

        if (user.getRole() != Role.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers can manage addresses");
        }

        return user;
    }

    // Someone else's address gets the same 404 as one that does not exist
    private Address getOwnedAddress(Long addressId, Long userId) {
        return addressRepository.findByIdAndUserId(addressId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Address not found"));
    }

    private void clearDefaultAddress(Long userId) {
        addressRepository.findByUserIdAndDefaultAddressTrue(userId)
                .ifPresent(address -> {
                    address.setDefaultAddress(false);
                    addressRepository.save(address);
                });
    }

    // Copies the typed values onto the entity, without stray spaces
    private void copyFields(Address address, AddressRequest request) {
        address.setRecipientName(request.recipientName().trim());
        address.setPhoneNumber(request.phoneNumber().trim());
        address.setAddressLine1(request.addressLine1().trim());
        address.setAddressLine2(blankToNull(request.addressLine2()));
        address.setCity(request.city().trim());
        address.setState(request.state().trim());
        address.setPinCode(request.pinCode().trim());
        address.setAddressType(request.addressType());
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private AddressResponse toResponse(Address address) {
        return new AddressResponse(
                address.getId(),
                address.getRecipientName(),
                address.getPhoneNumber(),
                address.getAddressLine1(),
                address.getAddressLine2(),
                address.getCity(),
                address.getState(),
                address.getPinCode(),
                address.getAddressType(),
                address.isDefaultAddress());
    }

    @Transactional(readOnly = true)
    public List<AddressResponse> getAddresses(String email) {
        User user = getCustomer(email);

        return addressRepository
                .findByUserIdOrderByDefaultAddressDescIdDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AddressResponse addAddress(String email, AddressRequest request) {

        User user = getCustomer(email);

        boolean firstAddress = addressRepository.countByUserId(user.getId()) == 0;
        boolean makeDefault = firstAddress || request.defaultAddress();

        if (makeDefault) {
            clearDefaultAddress(user.getId());
        }

        Address address = new Address();
        address.setUser(user);
        copyFields(address, request);
        address.setDefaultAddress(makeDefault);

        return toResponse(addressRepository.save(address));
    }

    @Transactional
    public AddressResponse updateAddress(
            String email, Long addressId, AddressRequest request) {

        User user = getCustomer(email);
        Address address = getOwnedAddress(addressId, user.getId());

        boolean wasDefault = address.isDefaultAddress();

        if (request.defaultAddress() && !wasDefault) {
            clearDefaultAddress(user.getId());
        }

        copyFields(address, request);

        // Editing the default address must not take the default away
        address.setDefaultAddress(request.defaultAddress() || wasDefault);

        return toResponse(addressRepository.save(address));
    }

    @Transactional
    public void deleteAddress(String email, Long addressId) {

        User user = getCustomer(email);
        Address address = getOwnedAddress(addressId, user.getId());

        boolean wasDefault = address.isDefaultAddress();

        addressRepository.delete(address);

        // The default is gone: the newest remaining address takes over
        if (wasDefault) {
            addressRepository
                    .findByUserIdOrderByDefaultAddressDescIdDesc(user.getId())
                    .stream()
                    .filter(a -> !a.getId().equals(addressId))
                    .findFirst()
                    .ifPresent(next -> {
                        next.setDefaultAddress(true);
                        addressRepository.save(next);
                    });
        }
    }

    @Transactional
    public AddressResponse setDefaultAddress(String email, Long addressId) {

        User user = getCustomer(email);
        Address address = getOwnedAddress(addressId, user.getId());

        if (!address.isDefaultAddress()) {
            clearDefaultAddress(user.getId());
            address.setDefaultAddress(true);
            addressRepository.save(address);
        }

        return toResponse(address);
    }
}
