package com.comment.webcut.module.room.dto.response;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import com.comment.webcut.module.room.domain.Room;
import com.comment.webcut.module.room.domain.RoomParticipant;
import com.comment.webcut.module.room.domain.value.RoomStatus;
import com.comment.webcut.module.video.domain.value.VideoStatus;

public record RoomResponse(
	UUID id,
	String roomCode,
	UUID hostId,
	UUID videoId,
	UUID backgroundPreviewId,
	RoomStatus roomStatus,
	VideoStatus videoStatus,
	Integer totalCuts,
	LocalDateTime createdAt,
	List<ParticipantInfo> participants) {

	public static RoomResponse from(Room room, List<RoomParticipant> participants, VideoStatus videoStatus) {
		List<ParticipantInfo> participantInfos = participants.stream()
			.map(p -> new ParticipantInfo(
				p.getMemberId(),
				p.getNickname(),
				p.getMemberId().equals(room.getHostId()),
				p.getReady(),
				p.getConnected()))
			.toList();

		return new RoomResponse(
			room.getId(),
			room.getRoomCode(),
			room.getHostId(),
			room.getVideoId(),
			room.getBackgroundPreviewId(),
			room.getStatus(),
			videoStatus,
			room.getTotalCuts(),
			room.getCreatedAt(),
			participantInfos);
	}

	public record ParticipantInfo(
		UUID id,
		String nickname,
		Boolean isHost,
		Boolean ready,
		Boolean connected) {
	}
}
