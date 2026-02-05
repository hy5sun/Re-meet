package com.comment.webcut.module.video.dto;

import java.util.UUID;

import com.comment.webcut.module.video.domain.Video;
import com.comment.webcut.module.video.domain.value.VideoStatus;

public record VideoWebSocketMessage(
	UUID videoId,
	VideoStatus status,
	String idlePosePath,
	String actionPosePath) {
	public static VideoWebSocketMessage from(Video video) {
		return new VideoWebSocketMessage(
			video.getId(),
			video.getStatus(),
			video.getIdlePosePath(),
			video.getActionPosePath());
	}
}
