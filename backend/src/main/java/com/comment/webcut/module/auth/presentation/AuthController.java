package com.comment.webcut.module.auth.presentation;

import java.util.Map;
import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.HttpCookie;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.auth.util.TokenCookieManager;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.auth.application.AuthService;
import com.comment.webcut.module.auth.dto.request.JoinRequest;
import com.comment.webcut.module.auth.dto.request.LoginRequest;
import com.comment.webcut.module.auth.dto.response.LoginResponse;
import com.comment.webcut.module.auth.dto.response.TokenResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController implements AuthControllerDocs {

	private final AuthService authService;
	private final TokenCookieManager tokenCookieManager;

	@Override
	@PostMapping("/join")
	public ResponseEntity<Response<UUID>> join(@Valid @RequestBody
	JoinRequest joinRequest) {
		UUID memberId = authService.join(joinRequest);
		return ResponseEntity.status(HttpStatus.CREATED)
			.body(Response.create("회원가입이 완료되었습니다.", memberId));
	}

	@Override
	@PostMapping("/login")
	public ResponseEntity<Response<LoginResponse>> login(@Valid @RequestBody
	LoginRequest loginRequest) {
		LoginResponse response = authService.login(loginRequest);

		HttpCookie accessTokenCookie = tokenCookieManager.createAccessTokenCookie(response.accessToken());
		HttpCookie refreshTokenCookie = tokenCookieManager.createRefreshTokenCookie(response.refreshToken());

		return ResponseEntity
			.ok()
			.header(HttpHeaders.SET_COOKIE, accessTokenCookie.toString())
			.header(HttpHeaders.SET_COOKIE, refreshTokenCookie.toString())
			.body(Response.ok("로그인이 완료되었습니다.", response));
	}

	@Override
	@PostMapping("/token/refresh")
	public ResponseEntity<Response<Map<String, Object>>> refresh(
		@CookieValue(name = REFRESH_TOKEN_COOKIE_NAME)
		String refreshToken) {
		TokenResponse response = authService.refresh(refreshToken);

		HttpCookie newAccessTokenCookie = tokenCookieManager.createAccessTokenCookie(response.accessToken());
		HttpCookie newRefreshTokenCookie = tokenCookieManager.createRefreshTokenCookie(response.refreshToken());

		return ResponseEntity
			.ok()
			.header(HttpHeaders.SET_COOKIE, newAccessTokenCookie.toString())
			.header(HttpHeaders.SET_COOKIE, newRefreshTokenCookie.toString())
			.body(Response.ok("토큰이 성공적으로 재발급되었습니다."));
	}

	@Override
	@PostMapping("/logout")
	public ResponseEntity<Response<Map<String, Object>>> logout(@Login
	UUID memberId) {
		authService.logout(memberId);

		ResponseCookie accessTokenCookie = tokenCookieManager.deleteAccessTokenCookie();
		ResponseCookie refreshTokenCookie = tokenCookieManager.deleteRefreshTokenCookie();

		return ResponseEntity
			.ok()
			.header(HttpHeaders.SET_COOKIE, accessTokenCookie.toString())
			.header(HttpHeaders.SET_COOKIE, refreshTokenCookie.toString())
			.body(Response.ok("로그아웃 되었습니다."));
	}

	@Override
	@DeleteMapping("/withdraw")
	public ResponseEntity<Response<Map<String, Object>>> withdraw(@Login
	UUID memberId) {
		authService.withdraw(memberId);

		ResponseCookie accessTokenCookie = tokenCookieManager.deleteAccessTokenCookie();
		ResponseCookie refreshTokenCookie = tokenCookieManager.deleteRefreshTokenCookie();

		return ResponseEntity
			.ok()
			.header(HttpHeaders.SET_COOKIE, accessTokenCookie.toString())
			.header(HttpHeaders.SET_COOKIE, refreshTokenCookie.toString())
			.body(Response.ok("회원 탈퇴가 완료되었습니다."));
	}
}
