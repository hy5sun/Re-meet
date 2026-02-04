package com.comment.webcut.module.chat.infrastructure;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.chat.domain.ChatMessage;

public interface ChatMessageJpaRepository extends JpaRepository<ChatMessage, UUID> {

	// 특정 세션의 대화 내역 조회
	List<ChatMessage> findByChatSessionIdOrderByCreatedAtAsc(UUID chatSessionId);
}
