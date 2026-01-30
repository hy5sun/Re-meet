package com.comment.webcut.module.auth.dto.response;

import java.util.UUID;

import com.comment.webcut.module.member.domain.Member;
import com.fasterxml.jackson.annotation.JsonIgnore;

public record LoginResponse(
	UUID id,
	String email,
	String nickname,

	@JsonIgnore
	String accessToken,

	@JsonIgnore
	String refreshToken) {
	public static LoginResponse of(
		Member member,
		String accessToken,
		String refreshToken) {
		return new LoginResponse(member.getId(), member.getEmail(), member.getNickname(), accessToken, refreshToken);
	}
}
