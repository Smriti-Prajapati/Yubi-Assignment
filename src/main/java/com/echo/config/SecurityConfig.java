package com.echo.config;

import com.echo.security.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * Security configuration implementing least-privilege role-based access.
 *
 * ADMIN    — full platform control
 * REVIEWER — compliance investigation (no policy CRUD, no simulation, no settings)
 * VIEWER   — read-only (no mutations at all)
 *
 * Authorization is enforced server-side. Frontend role checks are
 * supplementary UX only — they never replace these server-side rules.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final UserDetailsService userDetailsService;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth

                // ── Public ──────────────────────────────────────────────────
                .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/refresh").permitAll()
                .requestMatchers("/actuator/health").permitAll()
                .requestMatchers("/actuator/prometheus").permitAll()
                .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()

                // ── ADMIN only ───────────────────────────────────────────────
                // Policy management (create, update, enable/disable)
                .requestMatchers(HttpMethod.POST, "/api/policies").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/policies/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PATCH, "/api/policies/*/status").hasRole("ADMIN")
                // Call simulation — ADMIN only (Reviewer can view but not simulate in prod)
                .requestMatchers("/api/simulation/**").hasRole("ADMIN")
                // Reprocessing calls — ADMIN only
                .requestMatchers(HttpMethod.POST, "/api/calls/*/reprocess").hasRole("ADMIN")
                // Audit logs — ADMIN + REVIEWER (Viewer cannot see full audit trail)
                .requestMatchers("/api/audit-logs/**").hasAnyRole("ADMIN", "REVIEWER")

                // ── ADMIN + REVIEWER ─────────────────────────────────────────
                // Incident mutations
                .requestMatchers(HttpMethod.PATCH, "/api/incidents/*/status").hasAnyRole("ADMIN", "REVIEWER")
                .requestMatchers(HttpMethod.POST, "/api/incidents/*/assign").hasAnyRole("ADMIN", "REVIEWER")
                .requestMatchers(HttpMethod.POST, "/api/incidents/*/notes").hasAnyRole("ADMIN", "REVIEWER")

                // ── All authenticated ────────────────────────────────────────
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(List.of("*"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
}
