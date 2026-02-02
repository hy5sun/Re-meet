package com.comment.webcut.module.member.application;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.module.auth.dto.request.JoinRequest;
import com.comment.webcut.module.member.domain.Member;
import com.comment.webcut.module.member.dto.request.EditMemberInfoRequest;
import com.comment.webcut.module.member.dto.response.MemberInfoResponse;
import com.comment.webcut.module.member.dto.response.MemberSearchResponse;
import com.comment.webcut.module.member.infrastructure.MemberRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MemberService {

	private final MemberRepository memberRepository;

	public Member save(JoinRequest request, String encodedPassword) {
		Member member = Member.builder()
			.email(request.email())
			.password(encodedPassword)
			.nickname(request.nickname())
			.build();

		return memberRepository.save(member);
	}

	@Transactional(readOnly = true)
	public void validateDuplicateNickname(String nickname) {
		if (memberRepository.existsByNickname(nickname)) {
			throw new BusinessException(NICKNAME_ALREADY_EXISTS);
		}
	}

	@Transactional(readOnly = true)
	public void validateDuplicateEmail(String email) {
		if (memberRepository.existsByEmail(email)) {
			throw new BusinessException(EMAIL_ALREADY_EXISTS);
		}
	}

	@Transactional(readOnly = true)
	public Member findById(UUID memberId) {
		return memberRepository.findById(memberId)
			.orElseThrow(() -> new BusinessException(MEMBER_NOT_FOUND));
	}

	@Transactional(readOnly = true)
	public MemberInfoResponse getMemberInfo(UUID memberId) {
		Member member = findById(memberId);

		return MemberInfoResponse.from(member);
	}

	@Transactional
	public MemberInfoResponse editMemberInfo(UUID memberId, EditMemberInfoRequest request) {
		Member member = findById(memberId);

		member.changeNickname(request.nickname());

		return MemberInfoResponse.from(member);
	}

	@Transactional(readOnly = true)
	public MemberSearchResponse searchByNickname(String nickname) {
		Optional<Member> member = memberRepository.findByNickname(nickname);
		return MemberSearchResponse.from(member);
	}
}
