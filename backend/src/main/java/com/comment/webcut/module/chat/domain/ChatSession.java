package com.comment.webcut.module.chat.domain;

import java.util.UUID;

import jakarta.persistence.*;

import com.comment.webcut.common.domain.BaseCreatedTimeEntity;
import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.member.domain.Member;

import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "chat_session")
public class ChatSession extends BaseCreatedTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Column(name = "chat_session_id")
	private UUID id;

	// 대화한 사용자
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "member_id", nullable = false)
	private Member member;

	// 대화 상대(페르소나)
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "avatar_id", nullable = false)
	private Avatar avatar;

	@Builder
	public ChatSession(Member member, Avatar avatar) {
		this.member = member;
		this.avatar = avatar;
	}
}
