package com.venuehub.dto.response;

import java.util.List;

import com.venuehub.entity.AppUser;
import com.venuehub.entity.Role;
import com.venuehub.entity.UsageType;

/**
 * Phone is shown as "+91 98765 10002". The address comes in parts (for the edit form) and as one line (for showing).
 * Phone and address are null until sign-up step 2.
 */
public record ProfileResponse(Long id, String name, String email, Role role, String phone, String address,
                              String addressLine, String city, String pinCode,
                              List<UsageType> interests, boolean onboardingDone) {

    public static ProfileResponse from(AppUser u) {
        String p = u.getPhone();
        String shown = p != null && p.length() == 10 ? "+91 " + p.substring(0, 5) + " " + p.substring(5) : p;
        List<UsageType> interests = u.getInterests().stream().sorted().toList();
        return new ProfileResponse(u.getId(), u.getName(), u.getEmail(), u.getRole(), shown, u.getAddress(),
                u.getAddressLine(), u.getCity(), u.getPinCode(), interests, u.isOnboardingDone());
    }
}
