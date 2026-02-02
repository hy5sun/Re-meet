package com.comment.webcut.module.member.dto.response;

import java.util.List;
import java.util.Optional;

import com.comment.webcut.module.member.domain.Member;

public record MemberSearchResponse(
	List<MemberInfoResponse> member) {
	public static MemberSearchResponse from(List<Member> members) {
		List<MemberInfoResponse> memberInfos = members.stream()
			.map(MemberInfoResponse::from)
			.toList();
		return new MemberSearchResponse(memberInfos);
	}

	public static MemberSearchResponse from(Optional<Member> memberOptional) {
		return memberOptional
			.map(member -> new MemberSearchResponse(List.of(MemberInfoResponse.from(member))))
			.orElse(new MemberSearchResponse(List.of()));
	}
}
