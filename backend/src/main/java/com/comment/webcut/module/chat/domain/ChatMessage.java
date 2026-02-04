package com.comment.webcut.module.chat.domain;

import java.util.UUID;

import jakarta.persistence.*;

import com.comment.webcut.common.domain.BaseCreatedTimeEntity;
import com.comment.webcut.module.chat.domain.value.MessageRole;

import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "chat_message")
public class ChatMessage extends BaseCreatedTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(name = "chat_message_id")
	private UUID id;

	// 어떤 세션(채팅방)에 속한 메시지인지
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "chat_session_id", nullable = false)
	private ChatSession chatSession;

	// 화자 (USER or ASSISTANT)
	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private MessageRole role;

	// 대화 내용
	@Column(nullable = false, columnDefinition = "TEXT")
	private String content;

	@Builder
	public ChatMessage(ChatSession chatSession, MessageRole role, String content) {
		this.chatSession = chatSession;
		this.role = role;
		this.content = content;
	}
}
