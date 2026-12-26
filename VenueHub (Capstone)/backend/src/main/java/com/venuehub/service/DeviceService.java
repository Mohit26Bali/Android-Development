package com.venuehub.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.venuehub.entity.DeviceToken;
import com.venuehub.repository.DeviceTokenRepository;

@Service
public class DeviceService {

    private final DeviceTokenRepository devices;

    public DeviceService(DeviceTokenRepository devices) {
        this.devices = devices;
    }

    /** Remembers this phone for the user. A phone that signs in as someone else moves to that user. */
    @Transactional
    public void register(Long userId, String token, String platform) {
        devices.findByToken(token).ifPresentOrElse(
                existing -> existing.assign(userId, platform),
                () -> devices.save(new DeviceToken(userId, token, platform)));
    }

    /** Called on sign-out so the next person on this phone does not get the previous person's messages. */
    @Transactional
    public void unregister(Long userId, String token) {
        devices.findByToken(token).filter(d -> d.getUserId().equals(userId)).ifPresent(devices::delete);
    }
}
