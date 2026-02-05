package com.comment.webcut.module.video.dto.response;

import java.util.UUID;

import com.comment.webcut.module.video.domain.Video;
import com.comment.webcut.module.video.domain.value.VideoStatus;

public record VideoDetailResponse(
	UUID videoId,
	VideoStatus status,
	String idlePoseUrl,
	String actionPoseUrl) {
	public static VideoDetailResponse from(Video video, String idleUrl, String actionUrl) {
		return new VideoDetailResponse(
			video.getId(),
			video.getStatus(),
			idleUrl,
			actionUrl);
	}
}
