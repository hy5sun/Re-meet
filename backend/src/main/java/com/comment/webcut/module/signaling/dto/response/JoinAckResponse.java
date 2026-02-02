package com.comment.webcut.module.signaling.dto.response;

import java.util.List;

import com.comment.webcut.module.signaling.domain.JoinResult;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JoinAckResponse {

	private boolean success;
	private String reason;
	private String message;
	private List<ParticipantDto> participants;

	public static JoinAckResponse success(String message, List<JoinResult.ParticipantInfo> participants) {
		List<ParticipantDto> dtos = participants.stream()
			.map(p -> ParticipantDto.builder()
				.userId(p.getUserId())
				.nickname(p.getNickname())
				.isHost(p.isHost())
				.ready(p.isReady())
				.connected(p.isConnected())
				.build())
			.toList();

		return JoinAckResponse.builder()
			.success(true)
			.message(message)
			.participants(dtos)
			.build();
	}

	public static JoinAckResponse error(String reason, String message) {
		return JoinAckResponse.builder()
			.success(false)
			.reason(reason)
			.message(message)
			.build();
	}

	@Getter
	@Builder
	@NoArgsConstructor
	@AllArgsConstructor
	public static class ParticipantDto {
		private String userId;
		private String nickname;
		private boolean isHost;
		private boolean ready;
		private boolean connected;
	}
}
