package com.comment.webcut.module.member.dto.response;

/**
 * JWT 토큰 응답 DTO
 */
public record TokenResponse(
	String accessToken,
	String refreshToken,
	String tokenType) {
}
