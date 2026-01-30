package com.comment.webcut.module.member.dto.request;

import jakarta.validation.constraints.NotBlank;

public record TokenRefreshRequest(
	@NotBlank(message = "재발급을 위한 리프레시 토큰 정보가 누락되었습니다.")
	String refreshToken) {
}
