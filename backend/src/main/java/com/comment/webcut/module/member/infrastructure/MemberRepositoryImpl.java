package com.comment.webcut.module.member.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.member.domain.Member;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class MemberRepositoryImpl implements MemberRepository {

	private final MemberJpaRepository jpaRepository;

	@Override
	public Optional<Member> findByEmail(String email) {
		return jpaRepository.findByEmail(email);
	}

	@Override
	public Optional<Member> findById(UUID id) {
		return jpaRepository.findById(id);
	}

	@Override
	public Optional<Member> findByNickname(String nickname) {
		return jpaRepository.findByNickname(nickname);
	}

	@Override
	public Member save(Member member) {
		return jpaRepository.save(member);
	}

	@Override
	public boolean existsByEmail(String email) {
		return jpaRepository.existsByEmail(email);
	}

	@Override
	public boolean existsByNickname(String nickname) {
		return jpaRepository.existsByNickname(nickname);
	}
}
