package com.comment.webcut.module.member.infrastructure;

import java.util.Optional;
import java.util.UUID;

import com.comment.webcut.module.member.domain.Member;

public interface MemberRepository {
	Optional<Member> findByEmail(String email);

	Optional<Member> findById(UUID id);

	Optional<Member> findByNickname(String nickname);

	Member save(Member member);

	boolean existsByEmail(String email);

	boolean existsByNickname(String nickname);
}
