package com.comment.webcut.module.avatar.presentation;

import java.util.Map;
import java.util.UUID;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;

import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.avatar.dto.request.CreateAvatarRequest;
import com.comment.webcut.module.avatar.dto.response.AvatarDetailResponse;
import com.comment.webcut.module.avatar.dto.response.AvatarDto;
import com.comment.webcut.module.avatar.dto.response.AvatarListResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "아바타 API", description = "아바타 관련 기능입니다.")
public interface AvatarControllerDocs {

	@Operation(summary = "아바타 생성", description = "이미지 파일(필수)과 음성 파일(선택), 아바타 설정 정보(JSON)를 받아 새로운 아바타를 생성합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "201", description = "아바타 생성 성공"),
		@ApiResponse(responseCode = "400", description = "잘못된 요청 (이미지 파일 누락, 유효성 검증 실패 등)"),
		@ApiResponse(responseCode = "415", description = "지원하지 않는 미디어 타입 (Content-Type 확인 필요)")
	})
	ResponseEntity<Response<AvatarDto>> createAvatar(
		@Parameter(hidden = true)
		UUID memberId,
		@Parameter(description = "업로드할 음성 파일 (mp3, wav 등)", required = false)
		MultipartFile voice,
		@Parameter(description = "업로드할 이미지 파일 (jpg, png 등)", required = true)
		MultipartFile image,
		@Parameter(description = "아바타 생성 정보 (JSON)", required = true) @Valid
		CreateAvatarRequest request);

	@Operation(summary = "아바타 목록 조회", description = "사용자의 아바타 목록을 페이징하여 조회합니다.")
	@ApiResponses(value = {@ApiResponse(responseCode = "200", description = "목록 조회 성공")})
	ResponseEntity<Response<AvatarListResponse>> getAllAvatars(
		@Parameter(hidden = true)
		UUID memberId,
		@Parameter(description = "페이지 번호 (1부터 시작)", example = "1") @Min(1)
		Integer page,
		@Parameter(description = "페이지 당 항목 수", example = "5") @Min(1)
		Integer size);

	@Operation(summary = "아바타 상세 조회", description = "특정 아바타의 상세 정보를 조회합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "조회 성공"),
		@ApiResponse(responseCode = "404", description = "해당 ID의 아바타를 찾을 수 없음"),
		@ApiResponse(responseCode = "403", description = "해당 아바타에 대한 접근 권한 없음")
	})
	ResponseEntity<Response<AvatarDetailResponse>> getAvatarById(
		@Parameter(hidden = true)
		UUID memberId,
		@Parameter(description = "조회할 아바타의 ID", example = "uuid-string")
		UUID avatarId);

	@Operation(summary = "아바타 삭제", description = "특정 아바타를 삭제합니다. 삭제 후 복구할 수 없습니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "삭제 성공"),
		@ApiResponse(responseCode = "404", description = "해당 ID의 아바타를 찾을 수 없음")
	})
	ResponseEntity<Response<Map<String, Object>>> deleteAvatarById(
		@Parameter(hidden = true)
		UUID memberId,
		@Parameter(description = "삭제할 아바타의 ID", example = "uuid-string")
		UUID avatarId);
}
