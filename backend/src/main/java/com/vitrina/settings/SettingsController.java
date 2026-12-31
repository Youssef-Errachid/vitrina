package com.vitrina.settings;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

// Admin and public store settings. Nothing secret is stored or returned.
@RestController
public class SettingsController {

    private final SettingsService service;

    public SettingsController(SettingsService service) {
        this.service = service;
    }

    @GetMapping("/api/admin/settings")
    public SettingsResponse adminSettings() {
        return service.adminSettings();
    }

    @PutMapping("/api/admin/settings")
    public SettingsResponse updateSettings(@Valid @RequestBody SettingsRequest request) {
        return service.update(request);
    }

    @GetMapping("/api/public/settings")
    public SettingsResponse publicSettings() {
        return service.publicSettings();
    }
}
