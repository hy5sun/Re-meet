package com.comment.webcut.module.video.presentation;

import java.util.Map;
import java.util.UUID;

import org.springframework.http.ResponseEntity;

import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.video.dto.request.VideoCompleteRequest;
import com.comment.webcut.module.video.dto.response.VideoDetailResponse;
import com.comment.webcut.module.video.dto.response.VideoGenerateResponse;
import com.comment.webcut.module.video.dto.response.VideoListResponse;
import com.comment.webcut.module.video.dto.response.VideoStatusResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "아바타 영상 API", description = "아바타 영상 생성(Veo3), 상태 조회 및 관리 기능을 제공합니다.")
public interface VideoControllerDocs {

	@Operation(summary = "아바타 영상 생성 요청", description = "Veo3 모델에 프롬프트를 전송하여 영상 생성을 시작합니다.<br>" +
		"생성은 비동기로 진행되며, 완료 알림은 웹소켓을 통해 전달합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "201", description = "영상 생성 요청 성공"),
		@ApiResponse(responseCode = "404", description = "해당 아바타를 찾을 수 없음"),
		@ApiResponse(responseCode = "403", description = "해당 아바타에 대한 접근 권한 없음")
	})
	ResponseEntity<Response<VideoGenerateResponse>> generateVideo(
		@Parameter(hidden = true)
		UUID memberId,
		@Parameter(description = "영상을 생성할 아바타의 ID", required = true)
		UUID avatarId);

	@Operation(summary = "영상 생성 상태 조회 (Polling)", description = "웹소켓 연결이 안되어있거나 불안정할 때 영상 생성 완료 여부를 수동으로 확인하기 위해 사용합니다.<br>"
		+
		"웹소켓 사용 권장이며 현재 상태를 즉시 확인하는 용도로 적합합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "상태 조회 성공"),
		@ApiResponse(responseCode = "404", description = "해당 아바타를 찾을 수 없음")
	})
	ResponseEntity<Response<VideoStatusResponse>> getAvatarVideoStatus(
		@Parameter(hidden = true)
		UUID memberId,
		@Parameter(description = "상태를 조회할 아바타의 ID", required = true)
		UUID avatarId);

	@Operation(summary = "특정 아바타의 영상 목록 조회", description = "해당 아바타로 생성된 모든 영상 리스트를 조회합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "목록 조회 성공"),
		@ApiResponse(responseCode = "404", description = "해당 아바타를 찾을 수 없음")
	})
	ResponseEntity<Response<VideoListResponse>> getAllAvatarVideosByAvatarId(
		@Parameter(hidden = true)
		UUID memberId,
		@Parameter(description = "영상 목록을 조회할 아바타의 ID", required = true)
		UUID avatarId,
		@Parameter(description = "페이지 번호 (1부터 시작)", example = "1")
		int page,
		@Parameter(description = "페이지 당 항목 수", example = "10")
		int size);

	@Operation(summary = "아바타 영상 선택 (단일 상세 조회)", description = "사용자가 특정 영상을 선택했을 때 실행합니다.<br>" +
		"사진 촬영(캡처) 진입을 위해 필요한 영상의 상세 정보를 반환합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "상세 조회 성공"),
		@ApiResponse(responseCode = "404", description = "해당 영상을 찾을 수 없음"),
		@ApiResponse(responseCode = "403", description = "해당 영상에 대한 접근 권한 없음")
	})
	ResponseEntity<Response<VideoDetailResponse>> getAvatarVideoById(
		@Parameter(hidden = true)
		UUID memberId,
		@Parameter(description = "선택한 영상의 ID", required = true)
		UUID videoId);

	@Operation(summary = "아바타 영상 삭제", description = "생성된 특정 아바타 영상을 삭제합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "삭제 성공"),
		@ApiResponse(responseCode = "404", description = "해당 영상을 찾을 수 없음")
	})
	ResponseEntity<Response<Map<String, Object>>> deleteAvatarById(
		@Parameter(hidden = true)
		UUID memberId,
		@Parameter(description = "삭제할 영상의 ID", required = true)
		UUID videoId);

	@Operation(summary = "[내부용] 영상 생성 완료 콜백", description = "FastAPI에서 영상 생성이 완료되었을 때 호출하는 콜백 엔드포인트입니다.<br>" +
		"WebSocket을 통해 프론트엔드에 완료 알림을 전송합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "완료 처리 성공"),
		@ApiResponse(responseCode = "404", description = "해당 영상을 찾을 수 없음")
	})
	ResponseEntity<Response<Map<String, Object>>> completeVideo(
		@Parameter(description = "완료된 영상의 ID", required = true)
		UUID videoId,
		@Parameter(description = "영상 경로 정보", required = true)
		VideoCompleteRequest request);

	@Operation(summary = "[내부용] 영상 생성 실패 콜백", description = "FastAPI에서 영상 생성이 실패했을 때 호출하는 콜백 엔드포인트입니다.<br>" +
		"WebSocket을 통해 프론트엔드에 실패 알림을 전송합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "실패 처리 성공"),
		@ApiResponse(responseCode = "404", description = "해당 영상을 찾을 수 없음")
	})
	ResponseEntity<Response<Map<String, Object>>> failVideo(
		@Parameter(description = "실패한 영상의 ID", required = true)
		UUID videoId);
}
