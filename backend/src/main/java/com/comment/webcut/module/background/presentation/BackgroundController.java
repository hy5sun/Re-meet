package com.comment.webcut.module.background.presentation;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.background.application.BackgroundService;
import com.comment.webcut.module.background.dto.request.BackgroundColorRequest;
import com.comment.webcut.module.background.dto.response.BackgroundPreviewResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/rooms/{roomCode}/backgrounds")
@RequiredArgsConstructor
public class BackgroundController implements BackgroundControllerDocs {

	private final BackgroundService backgroundService;

	@Override
	@PostMapping("/color")
	public Response<BackgroundPreviewResponse> createColorBackground(
		@PathVariable
		String roomCode,
		@Valid @RequestBody
		BackgroundColorRequest request) {
		BackgroundPreviewResponse response = backgroundService.createColorBackground(roomCode, request);
		return Response.create("색상 배경이 설정되었습니다.", response);
	}

	@Override
	@PostMapping(value = "/upload", consumes = "multipart/form-data")
	public Response<BackgroundPreviewResponse> createUploadBackground(
		@PathVariable
		String roomCode,
		@RequestPart("file")
		MultipartFile file) {
		BackgroundPreviewResponse response = backgroundService.createUploadBackground(roomCode, file);
		return Response.create("이미지 배경이 업로드되었습니다.", response);
	}

	@Override
	@GetMapping
	public Response<List<BackgroundPreviewResponse>> getBackgrounds(
		@PathVariable
		String roomCode) {
		List<BackgroundPreviewResponse> response = backgroundService.getBackgrounds(roomCode);
		return Response.ok("배경 목록을 조회했습니다.", response);
	}

	@Override
	@GetMapping("/latest")
	public Response<BackgroundPreviewResponse> getLatestBackground(
		@PathVariable
		String roomCode) {
		BackgroundPreviewResponse response = backgroundService.getLatestBackground(roomCode);
		return Response.ok("현재 배경을 조회했습니다.", response);
	}
}
