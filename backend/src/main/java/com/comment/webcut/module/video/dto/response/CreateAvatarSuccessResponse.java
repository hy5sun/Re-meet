package com.comment.webcut.module.video.dto.response;

import java.util.UUID;

public record CreateAvatarSuccessResponse(
	UUID videoId,
	String videoUrl) {
}
