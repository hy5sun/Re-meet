package com.comment.webcut.module.chat.infrastructure;

import java.util.Optional;
import java.util.UUID;

import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.chat.domain.ChatSession;
import com.comment.webcut.module.member.domain.Member;

public interface ChatSessionRepository {
	ChatSession save(ChatSession chatSession);

	Optional<ChatSession> findById(UUID id);

	Optional<ChatSession> findTopByMemberAndAvatarOrderByCreatedAtDesc(Member member, Avatar avatar);

	void deleteAllByAvatarId(UUID avatarId);
}
