package com.comment.webcut.module.chat.infrastructure;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.comment.webcut.module.chat.domain.ChatMessage;

public interface ChatMessageJpaRepository extends JpaRepository<ChatMessage, UUID> {

	// 특정 세션에 속한 메시지 전체 조회
	List<ChatMessage> findAllByChatSessionIdOrderByCreatedAtAsc(UUID chatSessionId);

	@Modifying
	@Query("DELETE FROM ChatMessage cm WHERE cm.chatSession IN (SELECT cs FROM ChatSession cs WHERE cs.avatar.id = :avatarId)")
	void deleteAllByAvatarId(@Param("avatarId")
	UUID avatarId);
}
