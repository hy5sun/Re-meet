package com.comment.webcut.module.voice.domain;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.comment.webcut.common.domain.BaseCreatedTimeEntity;
import com.comment.webcut.module.voice.domain.value.VoiceType;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "avatar_voice_messages", uniqueConstraints = {
	@UniqueConstraint(columnNames = {"avatar_id", "voice_type"})
})
@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Voice extends BaseCreatedTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@JdbcTypeCode(SqlTypes.BINARY)
	@Column(columnDefinition = "BINARY(16)")
	private UUID id;

	@Column(nullable = false, columnDefinition = "BINARY(16)")
	private UUID avatarId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private VoiceType voiceType;

	@Column(nullable = false)
	private String audioPath;

	public void updateAudioPath(String audioPath) {
		this.audioPath = audioPath;
	}
}
