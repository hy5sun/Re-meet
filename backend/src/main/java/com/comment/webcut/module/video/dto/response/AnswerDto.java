package com.comment.webcut.module.video.dto.response;

import com.comment.webcut.module.avatar.domain.SurveyOption;

public record AnswerDto(
	String prompt) {
	public static AnswerDto from(SurveyOption surveyOption) {
		return new AnswerDto(surveyOption.getPrompt());
	}
}
