package com.comment.webcut.module.avatar.infrastructure;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.avatar.domain.Avatar;

public interface AvatarJpaRepository extends JpaRepository<Avatar, UUID> {
	Page<Avatar> findAllByMemberIdOrderByCreatedAtAsc(UUID memberId, Pageable pageable);
}
