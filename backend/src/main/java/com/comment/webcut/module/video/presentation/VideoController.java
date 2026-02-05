package com.comment.webcut.module.video.presentation;

import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.video.application.VideoService;
import com.comment.webcut.module.video.dto.request.VideoCompleteRequest;
import com.comment.webcut.module.video.dto.response.VideoDetailResponse;
import com.comment.webcut.module.video.dto.response.VideoGenerateResponse;
import com.comment.webcut.module.video.dto.response.VideoListResponse;
import com.comment.webcut.module.video.dto.response.VideoStatusResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@Validated
@RequestMapping("/api/v1")
public class VideoController implements VideoControllerDocs {

	private final VideoService videoService;

	@Override
	@PostMapping("/avatars/{avatarId}/videos")
	public ResponseEntity<Response<VideoGenerateResponse>> generateVideo(
		@Login
		UUID memberId,
		@PathVariable
		UUID avatarId) {
		VideoGenerateResponse response = videoService.generateVideo(memberId, avatarId);

		return ResponseEntity
			.status(HttpStatus.CREATED)
			.body(Response.create("특정 아바타의 영상 생성을 시작합니다.", response));
	}

	@Override
	@GetMapping("/videos/{videoId}/status")
	public ResponseEntity<Response<VideoStatusResponse>> getAvatarVideoStatus(
		@Login
		UUID memberId,
		@PathVariable
		UUID videoId) {
		VideoStatusResponse response = videoService.getAvatarVideoStatus(memberId, videoId);

		return ResponseEntity
			.ok()
			.body(Response.ok("영상 생성 상태를 조회했습니다.", response));
	}

	@Override
	@GetMapping("/avatars/{avatarId}/videos")
	public ResponseEntity<Response<VideoListResponse>> getAllAvatarVideosByAvatarId(
		@Login
		UUID memberId,
		@PathVariable
		UUID avatarId,
		@RequestParam(defaultValue = "1")
		int page,
		@RequestParam(defaultValue = "4")
		int size) {
		VideoListResponse response = videoService.getAllAvatarVideosByAvatarId(memberId, avatarId, page, size);

		return ResponseEntity
			.ok()
			.body(Response.ok("특정 아바타의 영상 목록을 조회했습니다.", response));
	}

	@Override
	@GetMapping("/videos/{videoId}")
	public ResponseEntity<Response<VideoDetailResponse>> getAvatarVideoById(
		@Login
		UUID memberId,
		@PathVariable
		UUID videoId) {
		VideoDetailResponse response = videoService.getAvatarVideoById(memberId, videoId);

		return ResponseEntity
			.ok()
			.body(Response.ok("아바타 영상을 상세 조회했습니다.", response));
	}

	@Override
	@DeleteMapping("/videos/{videoId}")
	public ResponseEntity<Response<Map<String, Object>>> deleteAvatarById(
		@Login
		UUID memberId,
		@PathVariable
		UUID videoId) {
		videoService.deleteAvatarVideoById(memberId, videoId);

		return ResponseEntity.ok().body(Response.ok("아바타 영상을 삭제했습니다."));
	}

	@Override
	@PostMapping("/videos/{videoId}/complete")
	public ResponseEntity<Response<Map<String, Object>>> completeVideo(
		@PathVariable
		UUID videoId,
		@RequestBody
		VideoCompleteRequest request) {
		videoService.completeVideo(videoId, request);
		return ResponseEntity.ok().body(Response.ok("영상 생성이 완료되었습니다."));
	}

	@Override
	@PostMapping("/videos/{videoId}/fail")
	public ResponseEntity<Response<Map<String, Object>>> failVideo(
		@PathVariable
		UUID videoId) {
		videoService.failVideo(videoId);
		return ResponseEntity.ok().body(Response.ok("영상 생성이 실패 처리되었습니다."));
	}
}
