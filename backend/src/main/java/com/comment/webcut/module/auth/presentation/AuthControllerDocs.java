package com.comment.webcut.module.auth.presentation;

import java.util.Map;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.RequestBody;

import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.auth.dto.request.JoinRequest;
import com.comment.webcut.module.auth.dto.request.LoginRequest;
import com.comment.webcut.module.auth.dto.response.LoginResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "인증 API", description = "회원가입, 로그인 및 토큰 관리 기능을 제공합니다.")
public interface AuthControllerDocs {

	public static final String REFRESH_TOKEN_COOKIE_NAME = "refresh_token";

	@Operation(summary = "회원 가입", description = "새로운 회원을 등록합니다.", security = {})
	@ApiResponses(value = { // ✅ Rule 9: 응답 코드 명세 추가
		@ApiResponse(responseCode = "201", description = "회원가입 성공"),
		@ApiResponse(responseCode = "409", description = "이미 존재하는 이메일")
	})
	ResponseEntity<Response<UUID>> join(@RequestBody
	JoinRequest request);

	@Operation(summary = "로그인", description = "이메일과 비밀번호로 로그인을 진행하고 액세스 및 리프레시 토큰을 발급합니다.", security = {})
	ResponseEntity<Response<LoginResponse>> login(@RequestBody
	LoginRequest request);

	@Operation(summary = "토큰 재발급", description = "리프레시 토큰을 사용하여 액세스 토큰을 갱신합니다.", security = {})
	ResponseEntity<Response<Map<String, Object>>> refresh(@CookieValue(name = REFRESH_TOKEN_COOKIE_NAME)
	String refreshToken);

	@Operation(summary = "로그아웃", description = "현재 로그인된 사용자의 세션(리프레시 토큰)을 만료시킵니다.")
	ResponseEntity<Response<Map<String, Object>>> logout(@Parameter(hidden = true)
	UUID memberId);

	@Operation(summary = "회원 탈퇴", description = "회원 정보를 삭제(Soft Delete) 처리합니다.")
	ResponseEntity<Response<Map<String, Object>>> withdraw(@Parameter(hidden = true)
	UUID memberId);
}
