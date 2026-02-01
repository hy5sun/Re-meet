package com.comment.webcut.module.background.dto.response;

public record BackgroundUploadDetail(String imageUrl) {

	public static BackgroundUploadDetail from(String fileKey, String baseUrl) {
		return new BackgroundUploadDetail(baseUrl + "/" + fileKey);
	}
}
