package com.comment.webcut.module.video.dto.response;

import java.util.List;

public record VideoListResponse(
	List<VideoDetailResponse> videos,
	int page,
	int size,
	long totalElements) {
	public static VideoListResponse of(List<VideoDetailResponse> videos, int page, int size, long totalElements) {
		return new VideoListResponse(videos, page, size, totalElements);
	}
}
