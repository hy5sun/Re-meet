package com.comment.webcut.module.signaling.dto.response;

import java.util.List;

import com.comment.webcut.module.signaling.dto.LayerInfo;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@AllArgsConstructor
public class RoomSessionResponse {
	private final String hostId;
	private final String currentStage;
	private final List<ParticipantInfo> participants;
	private final List<LayerInfo> layers;

	@Getter
	@Builder
	@AllArgsConstructor
	public static class ParticipantInfo {
		private final String userId;
		private final String nickname;
		private final boolean host;
		private final boolean ready;
		private final boolean connected;
		private final Double x;
		private final Double y;
		private final Double width;
		private final Double height;
	}
}
