package com.comment.webcut.module.avatar.dto.response;

import java.util.UUID;

import com.comment.webcut.module.avatar.domain.SurveyOption;

public record OptionDto(
	UUID optionId,
	String content) {
	public static OptionDto from(SurveyOption option) {
		return new OptionDto(option.getId(), option.getContent());
	}
}
