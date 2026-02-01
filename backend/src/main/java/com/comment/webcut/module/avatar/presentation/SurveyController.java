package com.comment.webcut.module.avatar.presentation;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.avatar.application.SurveyService;
import com.comment.webcut.module.avatar.dto.response.QuestionListResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@Validated
@RequestMapping("/api/v1/avatars/surveys")
public class SurveyController implements SurveyControllerDocs {

	private final SurveyService surveyService;

	/**
	 * 설문 질문과 답변 목록을 조회합니다.
	 *
	 * @return 설문 질문과 답변 목록
	 */
	@Override
	@GetMapping()
	public ResponseEntity<Response<QuestionListResponse>> getSurveyQuestionAndOptions() {
		QuestionListResponse response = surveyService.getSurveyQuestionAndOptions();
		return ResponseEntity.ok().body(Response.ok("설문 목록을 조회했습니다.", response));
	}
}
