package com.comment.webcut.module.room.domain;

import java.util.UUID;

import jakarta.persistence.*;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.comment.webcut.common.domain.BaseCreatedTimeEntity;

import lombok.*;

@Entity
@Table(name = "room_participants")
@Getter
@Builder
@AllArgsConstructor(access = AccessLevel.PRIVATE)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RoomParticipant extends BaseCreatedTimeEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@JdbcTypeCode(SqlTypes.BINARY)
	@Column(columnDefinition = "BINARY(16)")
	private UUID id;

	@Column(nullable = false, columnDefinition = "BINARY(16)")
	private UUID roomId;

	@Column(nullable = false, columnDefinition = "BINARY(16)")
	private UUID memberId;

	private String guestToken;

	private String nickname;

	@Column(nullable = false)
	private Boolean ready;

	@Column(nullable = false)
	private Boolean connected;

	public void connect() {
		this.connected = true;
	}

	public void disconnect() {
		this.connected = false;
	}

	public void updateReady(boolean ready) {
		this.ready = ready;
	}
}
