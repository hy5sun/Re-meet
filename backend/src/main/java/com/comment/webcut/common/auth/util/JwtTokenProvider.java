package com.comment.webcut.common.auth.util;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collection;
import java.util.Date;
import java.util.UUID;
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

import com.comment.webcut.common.auth.infrastructure.RefreshTokenRedisRepository;
import com.comment.webcut.common.exception.BusinessException;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
public class JwtTokenProvider {

	private static final String AUTHORITIES_KEY = "auth";

	private final SecretKey accessTokenKey;
	private final SecretKey refreshTokenKey;
	private final long accessTokenExpiration;
	private final long refreshTokenExpiration;
	private final RefreshTokenRedisRepository refreshTokenRedisRepository;

	public JwtTokenProvider(
		@Value("${jwt.access.secret}")
		String accessSecret,
		@Value("${jwt.access.expiration}")
		long accessExpiration,
		@Value("${jwt.refresh.secret}")
		String refreshSecret,
		@Value("${jwt.refresh.expiration}")
		long refreshExpiration,
		RefreshTokenRedisRepository refreshTokenRedisRepository) {

		this.accessTokenKey = Keys.hmacShaKeyFor(accessSecret.getBytes(StandardCharsets.UTF_8));
		this.refreshTokenKey = Keys.hmacShaKeyFor(refreshSecret.getBytes(StandardCharsets.UTF_8));
		this.accessTokenExpiration = accessExpiration;
		this.refreshTokenExpiration = refreshExpiration;
		this.refreshTokenRedisRepository = refreshTokenRedisRepository;
	}

	/**
	 * 액세스 토큰 생성
	 */
	public String createAccessToken(UUID memberId, String authorities) {
		return createToken(memberId.toString(), authorities, accessTokenExpiration, accessTokenKey);
	}

	/**
	 * 액세스 토큰 생성 (Authentication 기반)
	 */
	public String createAccessToken(Authentication authentication) {
		String authorities = authentication.getAuthorities().stream()
			.map(GrantedAuthority::getAuthority)
			.collect(Collectors.joining(","));
		return createToken(authentication.getName(), authorities, accessTokenExpiration, accessTokenKey);
	}

	/**
	 * 리프레시 토큰 생성 및 Redis 저장
	 */
	public String createRefreshToken(UUID memberId, String authorities) {
		String refreshToken = createToken(memberId.toString(), authorities, refreshTokenExpiration, refreshTokenKey);
		refreshTokenRedisRepository.save(memberId, refreshToken);
		return refreshToken;
	}

	/**
	 * 리프레시 토큰 생성 (Authentication 기반) 및 Redis 저장
	 */
	public String createRefreshToken(Authentication authentication) {
		String authorities = authentication.getAuthorities().stream()
			.map(GrantedAuthority::getAuthority)
			.collect(Collectors.joining(","));
		UUID memberId = UUID.fromString(authentication.getName());
		String refreshToken = createToken(authentication.getName(), authorities, refreshTokenExpiration,
			refreshTokenKey);
		refreshTokenRedisRepository.save(memberId, refreshToken);
		return refreshToken;
	}

	/**
	 * 리프레시 토큰 삭제
	 */
	public void deleteRefreshToken(UUID memberId) {
		refreshTokenRedisRepository.delete(memberId);
	}

	/**
	 * 액세스 토큰에서 memberId 추출
	 */
	public UUID getMemberIdFromAccessToken(String accessToken) {
		Claims claims = parseAccessTokenClaims(accessToken);
		return UUID.fromString(claims.getSubject());
	}

	/**
	 * 리프레시 토큰 검증 및 memberId 반환
	 */
	public UUID getMemberIdFromRefreshToken(String refreshToken) {
		Claims claims = parseRefreshTokenClaims(refreshToken);
		UUID memberId = UUID.fromString(claims.getSubject());
		validateRefreshTokenInRedis(memberId, refreshToken);
		return memberId;
	}

	/**
	 * 액세스 토큰으로부터 인증 정보 추출
	 */
	public Authentication getAuthentication(String accessToken) {
		Claims claims = parseAccessTokenClaims(accessToken);

		Collection<? extends GrantedAuthority> authorities = Arrays
			.stream(claims.get(AUTHORITIES_KEY).toString().split(","))
			.map(SimpleGrantedAuthority::new)
			.collect(Collectors.toList());

		UserDetails principal = new User(claims.getSubject(), "", authorities);
		return new UsernamePasswordAuthenticationToken(principal, "", authorities);
	}

	/**
	 * 액세스 토큰 유효성 검증
	 */
	public boolean validateAccessToken(String token) {
		try {
			Jwts.parser().verifyWith(accessTokenKey).build().parseSignedClaims(token);
			return true;
		} catch (ExpiredJwtException e) {
			log.debug("액세스 토큰 만료: {}", e.getMessage());
		} catch (JwtException e) {
			log.warn("액세스 토큰 검증 실패: {}", e.getMessage());
		}
		return false;
	}

	/**
	 * 리프레시 토큰 유효성 검증
	 */
	public boolean validateRefreshToken(String token) {
		try {
			Jwts.parser().verifyWith(refreshTokenKey).build().parseSignedClaims(token);
			return true;
		} catch (ExpiredJwtException e) {
			log.debug("리프레시 토큰 만료: {}", e.getMessage());
		} catch (JwtException e) {
			log.warn("리프레시 토큰 검증 실패: {}", e.getMessage());
		}
		return false;
	}

	private String createToken(String subject, String authorities, long expirationTime, SecretKey key) {
		Date issuedAt = new Date();
		Date expiredAt = new Date(issuedAt.getTime() + expirationTime);

		return Jwts.builder()
			.subject(subject)
			.claim(AUTHORITIES_KEY, authorities)
			.issuedAt(issuedAt)
			.expiration(expiredAt)
			.signWith(key)
			.compact();
	}

	private Claims parseAccessTokenClaims(String token) {
		try {
			return Jwts.parser()
				.verifyWith(accessTokenKey)
				.build()
				.parseSignedClaims(token)
				.getPayload();
		} catch (ExpiredJwtException e) {
			throw new BusinessException(TOKEN_EXPIRED);
		} catch (JwtException e) {
			log.warn("잘못된 액세스 토큰: {}", e.getMessage());
			throw new BusinessException(INVALID_TOKEN);
		}
	}

	private Claims parseRefreshTokenClaims(String token) {
		try {
			return Jwts.parser()
				.verifyWith(refreshTokenKey)
				.build()
				.parseSignedClaims(token)
				.getPayload();
		} catch (ExpiredJwtException e) {
			throw new BusinessException(REFRESH_TOKEN_EXPIRED);
		} catch (JwtException e) {
			log.warn("잘못된 리프레시 토큰: {}", e.getMessage());
			throw new BusinessException(INVALID_TOKEN);
		}
	}

	private void validateRefreshTokenInRedis(UUID memberId, String inputRefreshToken) {
		String storedToken = refreshTokenRedisRepository.get(memberId);

		if (storedToken == null) {
			log.warn("Redis에 리프레시 토큰이 존재하지 않음 - memberId: {}", memberId);
			throw new BusinessException(REFRESH_TOKEN_EXPIRED);
		}

		if (!storedToken.equals(inputRefreshToken)) {
			log.warn("리프레시 토큰 불일치 - memberId: {}", memberId);
			throw new BusinessException(TOKEN_MISMATCH);
		}
	}
}
