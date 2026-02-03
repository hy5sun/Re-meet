package com.comment.webcut.common.auth.config;

import java.util.Collections;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.HeadersConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.comment.webcut.common.auth.filter.JwtAuthenticationFilter;
import com.comment.webcut.common.auth.handler.CustomAccessDeniedHandler;
import com.comment.webcut.common.auth.handler.CustomAuthenticationEntryPoint;
import com.comment.webcut.common.auth.util.JwtTokenProvider;
import com.comment.webcut.common.auth.util.TokenCookieManager;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

	private final JwtTokenProvider jwtTokenProvider;
	private final TokenCookieManager tokenCookieManager;
	private final ObjectMapper objectMapper;
	private final CustomAuthenticationEntryPoint authenticationEntryPoint;
	private final CustomAccessDeniedHandler accessDeniedHandler;

	@Value("${app.cors.allowed-origins}")
	private String allowedOrigins;

	@Bean
	public JwtAuthenticationFilter jwtAuthenticationFilter() {
		return new JwtAuthenticationFilter(jwtTokenProvider, tokenCookieManager, objectMapper);
	}

	@Bean
	public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
		return http
			.cors(cors -> cors.configurationSource(corsConfigurationSource()))
			.csrf(AbstractHttpConfigurer::disable)
			.formLogin(AbstractHttpConfigurer::disable)
			.httpBasic(AbstractHttpConfigurer::disable)
			.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
			.headers(headers -> headers.frameOptions(HeadersConfigurer.FrameOptionsConfig::sameOrigin))
			.securityContext(context -> context.requireExplicitSave(false))
			.authorizeHttpRequests(auth -> auth
				.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll() // CORS preflight 요청 허용
				.requestMatchers(
					"/swagger-ui/**", // Swagger UI
					"/v3/api-docs/**", // Swagger API Docs
					"/api/v1/auth/join", // 회원가입
					"/api/v1/auth/login", // 로그인
					"/api/v1/auth/token/refresh", // 토큰 재발급
					"/api/v1/members/email-check", // 이메일 중복 확인
					"/api/v1/members/nickname-check", // 닉네임 중복 확인
					"/api/v1/files/**", // 파일 서빙
					"/h2-console/**", // H2 Console 접속 허용 추가
					"/test-client.html", // WebRTC 테스트 클라이언트
					"/api/v1/videos/*/complete", // FastAPI 콜백 (영상 생성 완료)
					"/api/v1/videos/*/fail", // FastAPI 콜백 (영상 생성 실패)
					"/error")
				.permitAll()
				.requestMatchers(HttpMethod.GET, "/api/v1/rooms/*") // 방 조회는 비인증 허용
				.permitAll()
				.anyRequest().authenticated())
			.addFilterBefore(jwtAuthenticationFilter(), UsernamePasswordAuthenticationFilter.class)
			.exceptionHandling(handler -> handler
				.authenticationEntryPoint(authenticationEntryPoint)
				.accessDeniedHandler(accessDeniedHandler))
			.build();
	}

	@Bean
	public CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration configuration = new CorsConfiguration();

		configuration.setAllowedOrigins(List.of(allowedOrigins));
		configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
		configuration.setAllowedHeaders(Collections.singletonList("*"));
		configuration.setExposedHeaders(List.of("Authorization", "Set-Cookie"));
		configuration.setAllowCredentials(true);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", configuration);
		return source;
	}

	@Bean
	public PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}
}
