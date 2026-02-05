package com.comment.webcut.module.chat.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.chat.domain.ChatSession;
import com.comment.webcut.module.member.domain.Member;

public interface ChatSessionJpaRepository extends JpaRepository<ChatSession, UUID> {

	Optional<ChatSession> findTopByMemberAndAvatarOrderByCreatedAtDesc(
		Member member,
		Avatar avatar);
}
