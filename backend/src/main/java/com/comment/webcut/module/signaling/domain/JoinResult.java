package com.comment.webcut.module.signaling.domain;

import java.util.List;

import com.comment.webcut.module.signaling.dto.LayerInfo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class JoinResult {

	public enum Status {
		SUCCESS,
		RECONNECTED,
		ROOM_NOT_FOUND,
		ROOM_FULL,
		INVALID_ROOM_STATUS
	}

	private final Status status;
	private final String message;
	private final List<ParticipantInfo> participants;
	private final String currentStage;
	private final List<LayerInfo> layers;

	// 기존 생성자 호환 (currentStage, layers 없이)
	public JoinResult(Status status, String message, List<ParticipantInfo> participants) {
		this(status, message, participants, null, null);
	}

	@Getter
	@Builder
	@AllArgsConstructor
	public static class ParticipantInfo {
		private final String userId;
		private final String nickname;
		private final boolean isHost;
		private final boolean ready;
		private final boolean connected;
		private final Double x;
		private final Double y;
		private final Double width;
		private final Double height;
	}
}
