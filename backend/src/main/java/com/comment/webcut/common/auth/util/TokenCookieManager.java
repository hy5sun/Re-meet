package com.comment.webcut.common.auth.util;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import com.comment.webcut.common.util.CookieUtil;

@Component
public class TokenCookieManager {

	private static final String ACCESS_TOKEN_COOKIE_NAME = "access_token";
	private static final String REFRESH_TOKEN_COOKIE_NAME = "refresh_token";
	private static final long ACCESS_TOKEN_MAX_AGE = 1800L;
	private static final long REFRESH_TOKEN_MAX_AGE = 604800L;

	private final CookieUtil cookieUtil;
	private final boolean secure;
	private final String sameSite;

	public TokenCookieManager(
		CookieUtil cookieUtil,
		@Value("${jwt.cookie.secure}")
		boolean secure,
		@Value("${jwt.cookie.same-site}")
		String sameSite) {
		this.cookieUtil = cookieUtil;
		this.secure = secure;
		this.sameSite = sameSite;
	}

	public ResponseCookie createAccessTokenCookie(String accessToken) {
		return cookieUtil.createCookie(ACCESS_TOKEN_COOKIE_NAME, accessToken, ACCESS_TOKEN_MAX_AGE, secure, sameSite);
	}

	public ResponseCookie createRefreshTokenCookie(String refreshToken) {
		return cookieUtil.createCookie(REFRESH_TOKEN_COOKIE_NAME, refreshToken, REFRESH_TOKEN_MAX_AGE, secure,
			sameSite);
	}

	public ResponseCookie deleteAccessTokenCookie() {
		return cookieUtil.deleteCookie(ACCESS_TOKEN_COOKIE_NAME, secure, sameSite);
	}

	public ResponseCookie deleteRefreshTokenCookie() {
		return cookieUtil.deleteCookie(REFRESH_TOKEN_COOKIE_NAME, secure, sameSite);
	}

	public String getAccessToken(HttpServletRequest request) {
		return cookieUtil.getCookieValue(request, ACCESS_TOKEN_COOKIE_NAME);
	}

	public String getRefreshToken(HttpServletRequest request) {
		return cookieUtil.getCookieValue(request, REFRESH_TOKEN_COOKIE_NAME);
	}
}
