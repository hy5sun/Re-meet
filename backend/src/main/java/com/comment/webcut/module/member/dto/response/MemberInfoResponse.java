package com.comment.webcut.module.member.dto.response;

import java.util.UUID;

import com.comment.webcut.module.member.domain.Member;

public record MemberInfoResponse(
	UUID memberId,
	String email,
	String nickname) {
	public static MemberInfoResponse from(Member member) {
		return new MemberInfoResponse(member.getId(), member.getEmail(), member.getNickname());
	}
}
