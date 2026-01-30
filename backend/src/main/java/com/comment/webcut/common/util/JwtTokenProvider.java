package com.comment.webcut.common.util;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collection;
import java.util.Date;
import java.util.stream.Collectors;
import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
public class JwtTokenProvider {

	private static final String AUTHORITIES_KEY = "auth";
	private final SecretKey key;
	private final long accessTokenValidityTime;
	private final long refreshTokenValidityTime = 7 * 24 * 60 * 60 * 1000L; // 리프레시 토큰 유효기간: 7일

	public JwtTokenProvider(
		@Value("${jwt.secret}")
		String secretKey,
		@Value("${jwt.expiration}")
		long validityInMilliseconds) {

		this.key = Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));
		this.accessTokenValidityTime = validityInMilliseconds;
	}

	/**
	 * 액세스 토큰 생성
	 */
	public String createToken(Authentication authentication) {
		return createToken(authentication, accessTokenValidityTime);
	}

	/**
	 * 리프레시 토큰 생성 (5번 리뷰 반영: 미사용 코드 실체화)
	 */
	public String createRefreshToken(Authentication authentication) {
		return createToken(authentication, refreshTokenValidityTime);
	}

	/**
	 * 공통 토큰 생성 로직
	 */
	private String createToken(Authentication authentication, long validityTime) {
		String authorities = authentication.getAuthorities().stream()
			.map(GrantedAuthority::getAuthority)
			.collect(Collectors.joining(","));

		long now = (new Date()).getTime();
		Date validity = new Date(now + validityTime);

		// Principal로부터 UUID(Username)를 가져옵니다.
		String memberId = authentication.getName();

		return Jwts.builder()
			.subject(memberId)
			.claim(AUTHORITIES_KEY, authorities)
			.signWith(key)
			.expiration(validity)
			.compact();
	}

	/**
	 * 토큰으로부터 인증 정보 추출
	 */
	public Authentication getAuthentication(String token) {
		Claims claims = parseClaims(token);

		Collection<? extends GrantedAuthority> authorities = Arrays
			.stream(claims.get(AUTHORITIES_KEY).toString().split(","))
			.map(SimpleGrantedAuthority::new)
			.collect(Collectors.toList());

		UserDetails principal = new User(claims.getSubject(), "", authorities);
		return new UsernamePasswordAuthenticationToken(principal, "", authorities);
	}

	/**
	 * 토큰 유효성 검증
	 */
	public boolean validateToken(String token) {
		try {
			Jwts.parser().verifyWith(key).build().parseSignedClaims(token);
			return true;
		} catch (Exception e) {
			log.info("JWT 토큰 검증 실패: {}", e.getMessage());
		}
		return false;
	}

	/**
	 * 토큰 재발급용 Claims 추출 (만료된 토큰에서도 정보 추출 가능)
	 */
	public Claims parseClaims(String token) {
		try {
			return Jwts.parser()
				.verifyWith(key)
				.build()
				.parseSignedClaims(token)
				.getPayload();
		} catch (ExpiredJwtException e) {
			// 만료된 토큰이라도 재발급을 위해 내부 Claims를 반환합니다.
			return e.getClaims();
		}
	}
}
