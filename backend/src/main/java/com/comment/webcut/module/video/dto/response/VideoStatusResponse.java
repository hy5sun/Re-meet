package com.comment.webcut.module.video.dto.response;

import com.comment.webcut.module.video.domain.value.VideoStatus;

public record VideoStatusResponse(
	VideoStatus status,
	String idlePoseUrl,
	String actionPoseUrl) {
}
