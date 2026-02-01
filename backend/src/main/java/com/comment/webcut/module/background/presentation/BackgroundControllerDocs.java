package com.comment.webcut.module.background.presentation;

import java.util.List;

import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.background.dto.request.BackgroundColorRequest;
import com.comment.webcut.module.background.dto.response.BackgroundPreviewResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "배경 API", description = "촬영 방 배경 설정 관련 기능입니다.")
public interface BackgroundControllerDocs {

	@Operation(summary = "단색 배경 설정", description = "색상 코드(hex)를 지정하여 단색 배경을 설정합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "201", description = "단색 배경 설정 성공"),
		@ApiResponse(responseCode = "400", description = "잘못된 요청 (색상 코드 누락)"),
		@ApiResponse(responseCode = "404", description = "방을 찾을 수 없음")
	})
	Response<BackgroundPreviewResponse> createColorBackground(
		@Parameter(description = "방 코드", required = true)
		String roomCode,
		BackgroundColorRequest request);

	@Operation(summary = "이미지 배경 업로드", description = "이미지 파일을 업로드하여 배경으로 설정합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "201", description = "이미지 배경 업로드 성공"),
		@ApiResponse(responseCode = "400", description = "잘못된 요청 (파일 누락, 크기 초과, 타입 불일치)"),
		@ApiResponse(responseCode = "404", description = "방을 찾을 수 없음")
	})
	Response<BackgroundPreviewResponse> createUploadBackground(
		@Parameter(description = "방 코드", required = true)
		String roomCode,
		@Parameter(description = "업로드할 이미지 파일 (jpg, png, webp)", required = true)
		MultipartFile file);

	@Operation(summary = "배경 목록 조회", description = "방에 설정된 모든 배경 목록을 조회합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "배경 목록 조회 성공"),
		@ApiResponse(responseCode = "404", description = "방을 찾을 수 없음")
	})
	Response<List<BackgroundPreviewResponse>> getBackgrounds(
		@Parameter(description = "방 코드", required = true)
		String roomCode);

	@Operation(summary = "현재 배경 조회", description = "방에 설정된 현재(최신) 배경을 조회합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "현재 배경 조회 성공"),
		@ApiResponse(responseCode = "404", description = "방 또는 배경을 찾을 수 없음")
	})
	Response<BackgroundPreviewResponse> getLatestBackground(
		@Parameter(description = "방 코드", required = true)
		String roomCode);
}
