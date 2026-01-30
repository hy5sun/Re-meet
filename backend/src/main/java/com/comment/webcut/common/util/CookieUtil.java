package com.comment.webcut.common.util;

import java.util.Arrays;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

@Component
public class CookieUtil {

	public ResponseCookie createCookie(String name, String value, long maxAge, boolean secure, String sameSite) {
		return ResponseCookie.from(name, value)
			.httpOnly(true)
			.secure(secure)
			.sameSite(sameSite)
			.path("/")
			.maxAge(maxAge)
			.build();
	}

	public ResponseCookie deleteCookie(String name, boolean secure, String sameSite) {
		return ResponseCookie.from(name, "")
			.httpOnly(true)
			.secure(secure)
			.sameSite(sameSite)
			.path("/")
			.maxAge(0)
			.build();
	}

	public String getCookieValue(HttpServletRequest request, String cookieName) {
		Cookie[] cookies = request.getCookies();

		if (cookies == null) {
			return null;
		}

		return Arrays.stream(cookies)
			.filter(cookie -> cookieName.equals(cookie.getName()))
			.findFirst()
			.map(Cookie::getValue)
			.orElse(null);
	}
}
