package com.vitrina.auth.service;

import com.vitrina.auth.dto.*;
import com.vitrina.auth.repository.AdminRepository;
import com.vitrina.ratelimit.FixedWindowRateLimiter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;

@Service
public class AuthService {

    private final AdminRepository admins;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final FixedWindowRateLimiter rateLimiter;
    private final int maxAttempts;
    private final Duration window;
    private final String dummyHash;

    public AuthService(AdminRepository admins, PasswordEncoder passwordEncoder, JwtEncoder jwtEncoder,
                       FixedWindowRateLimiter rateLimiter,
                       @Value("${app.login.rate-limit.max:5}") int maxAttempts,
                       @Value("${app.login.rate-limit.window-minutes:15}") long windowMinutes) {
        this.admins = admins;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.rateLimiter = rateLimiter;
        this.maxAttempts = maxAttempts;
        this.window = Duration.ofMinutes(windowMinutes);
        this.dummyHash = passwordEncoder.encode("vitrina-timing-only-dummy-password");
    }

    public LoginResponse login(LoginRequest request, String clientIp) {
        String key = "rate:login:" + (clientIp == null ? "" : clientIp);
        // Reserve before BCrypt so parallel requests cannot exceed the failed-attempt limit.
        FixedWindowRateLimiter.Attempt attempt = rateLimiter.tryAcquire(key, maxAttempts, window);
        if (!attempt.allowed()) {
            throw new LoginRateLimitedException(attempt.retryAfterSeconds());
        }

        var admin = admins.findByEmail(request.email());
        String passwordHash = admin.map(a -> a.getPasswordHash()).orElse(dummyHash);
        boolean matches = passwordEncoder.matches(request.password(), passwordHash);
        if (admin.isEmpty() || !matches) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        rateLimiter.clear(key);

        var now = Instant.now();
        var claims = JwtClaimsSet.builder()
                .subject(admin.get().getEmail())
                .issuedAt(now)
                .expiresAt(now.plus(Duration.ofHours(8)))
                .claim("scope", "ADMIN")
                .build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        var token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new LoginResponse(token);
    }
}
