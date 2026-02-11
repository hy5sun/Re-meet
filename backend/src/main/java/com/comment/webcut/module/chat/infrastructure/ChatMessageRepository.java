package com.comment.webcut.module.chat.infrastructure;

import java.util.List;
import java.util.UUID;

import com.comment.webcut.module.chat.domain.ChatMessage;

public interface ChatMessageRepository {
	ChatMessage save(ChatMessage chatMessage);

	List<ChatMessage> findAllByChatSessionIdOrderByCreatedAtAsc(UUID chatSessionId);

	void deleteAllByAvatarId(UUID avatarId);
}
