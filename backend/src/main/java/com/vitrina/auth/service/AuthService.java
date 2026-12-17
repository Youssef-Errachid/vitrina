package com.vitrina.auth.service;

import com.vitrina.auth.dto.*;
import com.vitrina.auth.repository.AdminRepository;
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

    public AuthService(AdminRepository admins, PasswordEncoder passwordEncoder, JwtEncoder jwtEncoder) {
        this.admins = admins;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
    }

    public LoginResponse login(LoginRequest request) {
        var admin = admins.findByEmail(request.email())
                .filter(a -> passwordEncoder.matches(request.password(), a.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));

        var now = Instant.now();
        var claims = JwtClaimsSet.builder()
                .subject(admin.getEmail())
                .issuedAt(now)
                .expiresAt(now.plus(Duration.ofHours(8)))
                .claim("scope", "ADMIN")
                .build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        var token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new LoginResponse(token);
    }
}