package com.comment.webcut.module.avatar.dto.response;

import java.util.List;
import java.util.UUID;

import com.comment.webcut.module.avatar.domain.Avatar;

public record AvatarDetailResponse(
	UUID avatarId,
	String name,
	String description,
	String avatarRole,
	String memberRole,
	Boolean dead,
	String imageUrl,
	String thumbnailImageUrl,
	String voiceUrl,
	List<QuestionAndAnswerDto> answers) {
	public static AvatarDetailResponse from(Avatar avatar, List<QuestionAndAnswerDto> answers, String fullImageUrl,
		String fullThumbnailUrl, String fullVoiceUrl) {
		return new AvatarDetailResponse(
			avatar.getId(),
			avatar.getName(),
			avatar.getDescription(),
			avatar.getAvatarRole(),
			avatar.getMemberRole(),
			avatar.getDead(),
			fullImageUrl,
			fullThumbnailUrl,
			fullVoiceUrl,
			answers);
	}
}
