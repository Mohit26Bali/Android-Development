package com.venuehub.service;

import java.util.HashSet;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.dto.request.ChangePasswordRequest;
import com.venuehub.dto.request.InterestsRequest;
import com.venuehub.dto.request.UpdateContactRequest;
import com.venuehub.dto.request.UpdateNameRequest;
import com.venuehub.dto.response.ProfileResponse;
import com.venuehub.entity.AppUser;
import com.venuehub.entity.UsageType;
import com.venuehub.exception.FieldProblemException;
import com.venuehub.repository.AppUserRepository;
import com.venuehub.validation.AddressRules;
import com.venuehub.validation.PhoneNumbers;

@Service
public class ProfileService {

    private final AppUserRepository users;
    private final PasswordEncoder encoder;

    public ProfileService(AppUserRepository users, PasswordEncoder encoder) {
        this.users = users;
        this.encoder = encoder;
    }

    @Transactional(readOnly = true)
    public ProfileResponse get(Long userId) {
        return ProfileResponse.from(find(userId));
    }

    @Transactional
    public ProfileResponse rename(Long userId, UpdateNameRequest request) {
        AppUser user = find(userId);
        user.rename(request.name().trim());
        return ProfileResponse.from(user);
    }

    /** Sign-up step 2, and Profile later. The phone is stored as 10 digits. */
    @Transactional
    public ProfileResponse updateContact(Long userId, UpdateContactRequest request) {
        AppUser user = find(userId);
        if (!AddressRules.looksReal(request.addressLine())) {
            throw new FieldProblemException(HttpStatus.BAD_REQUEST, "addressLine",
                    "Enter your house number and street, for example 12 Lake View Road");
        }
        user.updateContact(PhoneNumbers.normalize(request.phone()), request.addressLine().trim(),
                request.city().trim(), request.pinCode());
        return ProfileResponse.from(user);
    }

    /** Sign-up step 3. Needs step 2 first. An empty list is "skip", and it finishes sign-up too. */
    @Transactional
    public ProfileResponse saveInterests(Long userId, InterestsRequest request) {
        AppUser user = find(userId);
        if (!user.hasContact()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Add your phone number and address first.");
        }
        Set<UsageType> chosen = request.interests() == null ? new HashSet<>() : new HashSet<>(request.interests());
        user.finishOnboarding(chosen);
        return ProfileResponse.from(user);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        AppUser user = find(userId);
        if (!encoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new FieldProblemException(HttpStatus.UNAUTHORIZED, "currentPassword", "Your current password is not correct");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw new FieldProblemException(HttpStatus.BAD_REQUEST, "newPassword", "Choose a password different from the current one");
        }
        user.changePassword(encoder.encode(request.newPassword()));
    }

    private AppUser find(Long id) {
        return users.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
    }
}
