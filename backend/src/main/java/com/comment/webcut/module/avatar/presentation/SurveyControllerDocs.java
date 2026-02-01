package com.comment.webcut.module.avatar.presentation;

import org.springframework.http.ResponseEntity;

import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.avatar.dto.response.QuestionListResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "설문 API", description = "아바타 생성을 위한 설문 관련 기능입니다.")
public interface SurveyControllerDocs {

	@Operation(summary = "설문 질문 및 옵션 목록 조회", description = "아바타 생성 시 필요한 설문 질문과 각 질문의 선택 옵션을 조회합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "설문 목록 조회 성공")
	})
	ResponseEntity<Response<QuestionListResponse>> getSurveyQuestionAndOptions();
}
