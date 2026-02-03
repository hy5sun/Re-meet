package com.comment.webcut.module.signaling.dto.response;

import java.util.List;

import com.comment.webcut.module.signaling.domain.JoinResult;
import com.comment.webcut.module.signaling.dto.LayerInfo;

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
	private String currentStage;
	private List<LayerInfo> layers;

	public static JoinAckResponse success(String message, List<JoinResult.ParticipantInfo> participants,
		String currentStage, List<LayerInfo> layers) {
		List<ParticipantDto> dtos = participants.stream()
			.map(p -> ParticipantDto.builder()
				.userId(p.getUserId())
				.nickname(p.getNickname())
				.isHost(p.isHost())
				.ready(p.isReady())
				.connected(p.isConnected())
				.x(p.getX())
				.y(p.getY())
				.build())
			.toList();

		return JoinAckResponse.builder()
			.success(true)
			.message(message)
			.participants(dtos)
			.currentStage(currentStage)
			.layers(layers)
			.build();
	}

	// 기존 메서드 호환 (currentStage, layers 없이)
	public static JoinAckResponse success(String message, List<JoinResult.ParticipantInfo> participants) {
		return success(message, participants, null, null);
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
		private Double x;
		private Double y;
	}
}
