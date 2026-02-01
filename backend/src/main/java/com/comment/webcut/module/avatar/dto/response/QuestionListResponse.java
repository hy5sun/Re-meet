package com.comment.webcut.module.avatar.dto.response;

import java.util.List;
import java.util.UUID;

import com.comment.webcut.module.avatar.domain.SurveyQuestion;

public record QuestionListResponse(
	List<QuestionDto> questions) {

	public static QuestionListResponse from(List<QuestionDto> questionDtos) {
		return new QuestionListResponse(questionDtos != null ? questionDtos : List.of());
	}

	public record QuestionDto(
		UUID questionId,
		String title,
		Boolean required,
		List<OptionDto> options) {
		public static QuestionDto from(SurveyQuestion question, List<OptionDto> options) {
			return new QuestionDto(question.getId(), question.getTitle(), question.getRequired(), options);
		}
	}
}
