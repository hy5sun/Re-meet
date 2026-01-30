package com.comment.webcut.module.auth.dto.response;

import com.fasterxml.jackson.annotation.JsonIgnore;

public record TokenResponse(
	@JsonIgnore
	String accessToken,

	@JsonIgnore
	String refreshToken) {
	public static TokenResponse of(
		String accessToken,
		String refreshToken) {
		return new TokenResponse(accessToken, refreshToken);
	}
}
