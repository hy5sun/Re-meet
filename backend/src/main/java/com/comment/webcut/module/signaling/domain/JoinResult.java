package com.comment.webcut.module.signaling.domain;

import java.util.List;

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

	@Getter
	@Builder
	@AllArgsConstructor
	public static class ParticipantInfo {
		private final String userId;
		private final String nickname;
		private final boolean isHost;
		private final boolean ready;
		private final boolean connected;
	}
}
