package com.comment.webcut.module.avatar.presentation;

import java.util.Map;
import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.avatar.application.AvatarService;
import com.comment.webcut.module.avatar.dto.request.CreateAvatarRequest;
import com.comment.webcut.module.avatar.dto.response.AvatarDetailResponse;
import com.comment.webcut.module.avatar.dto.response.AvatarDto;
import com.comment.webcut.module.avatar.dto.response.AvatarListResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@Validated
@RequestMapping("/api/v1/avatars")
public class AvatarController implements AvatarControllerDocs {

	private final AvatarService avatarService;

	/**
	 * 아바타를 생성합니다.
	 *
	 * @param memberId 회원 ID
	 * @param image 아바타 이미지
	 * @param request 아바타 프롬프트
	 * @return 생성된 아바타 상세 응답
	 */
	@Override
	@PostMapping()
	public ResponseEntity<Response<AvatarDto>> createAvatar(
		@Login
		UUID memberId,
		@RequestPart(value = "voice", required = false)
		final MultipartFile voice,
		@RequestPart("image")
		final MultipartFile image,
		@Valid @RequestPart("persona")
		CreateAvatarRequest request) {
		AvatarDto response = avatarService.createAvatar(memberId, image, voice, request);

		return ResponseEntity.status(HttpStatus.CREATED)
			.body(Response.create("아바타를 생성하였습니다.", response));
	}

	/**
	 * 회원의 아바타 목록을 조회합니다.
	 *
	 * @param memberId 회원 ID
	 * @param page 페이지 번호 (1부터 시작)
	 * @param size 페이지 크기
	 * @return 아바타 목록 응답
	 */
	@Override
	@GetMapping()
	public ResponseEntity<Response<AvatarListResponse>> getAllAvatars(
		@Login
		UUID memberId,
		@RequestParam(value = "page", defaultValue = "1")
		Integer page,
		@RequestParam(value = "size", defaultValue = "5")
		Integer size) {
		AvatarListResponse response = avatarService.getAllAvatars(memberId, page, size);

		return ResponseEntity.ok().body(Response.ok("아바타 목록을 조회했습니다.", response));
	}

	/**
	 * 아바타 상세를 조회합니다.
	 *
	 * @param memberId 회원 ID
	 * @param avatarId 아바타 ID
	 * @return 아바타 상세 응답
	 */
	@Override
	@GetMapping("/{avatarId}")
	public ResponseEntity<Response<AvatarDetailResponse>> getAvatarById(
		@Login
		UUID memberId,
		@PathVariable
		UUID avatarId) {
		AvatarDetailResponse avatarDetailResponse = avatarService.getAvatarById(memberId, avatarId);

		return ResponseEntity.ok().body(Response.ok("아바타를 상세 조회했습니다.", avatarDetailResponse));
	}

	/**
	 * 아바타를 삭제합니다.
	 *
	 * @param memberId 회원 ID
	 * @param avatarId 아바타 ID
	 * @return 빈 응답 맵
	 */
	@Override
	@DeleteMapping("/{avatarId}")
	public ResponseEntity<Response<Map<String, Object>>> deleteAvatarById(
		@Login
		UUID memberId,
		@PathVariable
		UUID avatarId) {
		avatarService.deleteAvatarById(memberId, avatarId);

		return ResponseEntity.ok().body(Response.ok("아바타를 삭제했습니다."));
	}
}
