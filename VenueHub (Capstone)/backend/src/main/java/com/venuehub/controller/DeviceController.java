package com.venuehub.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.venuehub.dto.request.DeviceRequest;
import com.venuehub.security.CurrentUser;
import com.venuehub.service.DeviceService;

import jakarta.validation.Valid;

/** The phone tells the server where to send push notifications for the signed-in user. */
@RestController
@RequestMapping("/api/v1/devices")
public class DeviceController {

    private final DeviceService devices;

    public DeviceController(DeviceService devices) {
        this.devices = devices;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void register(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody DeviceRequest request) {
        devices.register(CurrentUser.from(jwt).id(), request.token(), request.platform());
    }

    /** Called on sign-out. */
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unregister(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody DeviceRequest request) {
        devices.unregister(CurrentUser.from(jwt).id(), request.token());
    }
}
