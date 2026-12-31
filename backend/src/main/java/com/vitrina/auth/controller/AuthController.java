package com.vitrina.auth.controller;

import com.vitrina.auth.dto.*;
import com.vitrina.auth.service.AuthService;
import com.vitrina.auth.service.LoginRateLimitedException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/api/public/auth/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        try {
            return ResponseEntity.ok(authService.login(request, http.getRemoteAddr()));
        } catch (LoginRateLimitedException e) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header(HttpHeaders.RETRY_AFTER, String.valueOf(e.retryAfterSeconds()))
                    .build();
        }
    }

    @GetMapping("/api/admin/me")
    public String me(Authentication authentication) {
        return authentication.getName();
    }
}
