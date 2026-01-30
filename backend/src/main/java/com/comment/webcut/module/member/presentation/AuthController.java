package com.comment.webcut.module.member.presentation;

import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.member.application.AuthService;
import com.comment.webcut.module.member.dto.request.JoinRequest;
import com.comment.webcut.module.member.dto.request.LoginRequest;
import com.comment.webcut.module.member.dto.request.TokenRefreshRequest;
import com.comment.webcut.module.member.dto.response.TokenResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController implements AuthControllerDocs {

	private final AuthService authService;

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
	public ResponseEntity<Response<TokenResponse>> login(@Valid @RequestBody
	LoginRequest loginRequest) {
		TokenResponse tokenResponse = authService.login(loginRequest);
		return ResponseEntity.ok(Response.ok("로그인이 완료되었습니다.", tokenResponse));
	}

	@Override
	@PostMapping("/token/refresh")
	public ResponseEntity<Response<TokenResponse>> refresh(@Valid @RequestBody
	TokenRefreshRequest request) {
		TokenResponse tokenResponse = authService.refresh(request.refreshToken());
		return ResponseEntity.ok(Response.ok("토큰이 성공적으로 재발급되었습니다.", tokenResponse));
	}

	@Override
	@PostMapping("/logout")
	public ResponseEntity<Response<Void>> logout(@Login
	UUID memberId) {
		authService.logoutById(memberId);
		return ResponseEntity.ok(Response.ok("로그아웃 되었습니다.", null));
	}

	@Override
	@DeleteMapping("/withdraw")
	public ResponseEntity<Response<Void>> withdraw(@Login
	UUID memberId) {
		authService.withdraw(memberId);
		return ResponseEntity.ok(Response.ok("회원 탈퇴가 완료되었습니다.", null));
	}
}
