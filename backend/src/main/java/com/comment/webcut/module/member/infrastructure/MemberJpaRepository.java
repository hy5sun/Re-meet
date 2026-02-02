package com.comment.webcut.module.member.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.member.domain.Member;

/**
 * Spring Data JPA 전용 인터페이스
 * 프로젝트 컨벤션 및 타 모듈과의 일관성을 위해 public으로 선언합니다.
 */
public interface MemberJpaRepository extends JpaRepository<Member, UUID> {

	Optional<Member> findByEmail(String email);

	Optional<Member> findByNickname(String nickname);

	boolean existsByEmail(String email);

	boolean existsByNickname(String nickname);
}
