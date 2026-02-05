package com.comment.webcut.module.video.dto.response;

import java.util.UUID;

import com.comment.webcut.module.video.domain.value.VideoStatus;

public record VideoGenerateResponse(
	UUID videoId,
	VideoStatus status) {
}
