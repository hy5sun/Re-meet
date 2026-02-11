package com.comment.webcut.module.chat.infrastructure;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.chat.domain.ChatMessage;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class ChatMessageRepositoryImpl implements ChatMessageRepository {

	private final ChatMessageJpaRepository chatMessageJpaRepository;

	@Override
	public ChatMessage save(ChatMessage chatMessage) {
		return chatMessageJpaRepository.save(chatMessage);
	}

	@Override
	public List<ChatMessage> findAllByChatSessionIdOrderByCreatedAtAsc(UUID chatSessionId) {
		return chatMessageJpaRepository.findAllByChatSessionIdOrderByCreatedAtAsc(chatSessionId);
	}

	@Override
	public void deleteAllByAvatarId(UUID avatarId) {
		chatMessageJpaRepository.deleteAllByAvatarId(avatarId);
	}
}
