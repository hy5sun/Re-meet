package com.comment.webcut.module.chat.infrastructure;

import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.chat.domain.ChatSession;
import com.comment.webcut.module.member.domain.Member;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class ChatSessionRepositoryImpl implements ChatSessionRepository {

	private final ChatSessionJpaRepository chatSessionJpaRepository;

	@Override
	public ChatSession save(ChatSession chatSession) {
		return chatSessionJpaRepository.save(chatSession);
	}

	@Override
	public Optional<ChatSession> findById(UUID id) {
		return chatSessionJpaRepository.findById(id);
	}

	@Override
	public Optional<ChatSession> findTopByMemberAndAvatarOrderByCreatedAtDesc(Member member, Avatar avatar) {
		return chatSessionJpaRepository.findTopByMemberAndAvatarOrderByCreatedAtDesc(member, avatar);
	}

	@Override
	public void deleteAllByAvatarId(UUID avatarId) {
		chatSessionJpaRepository.deleteAllByAvatarId(avatarId);
	}
}
