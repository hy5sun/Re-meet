package com.comment.webcut.module.shoot.presentation;

import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.shoot.application.ShootService;
import com.comment.webcut.module.shoot.dto.response.CaptureCutResponse;
import com.comment.webcut.module.shoot.dto.response.RoomShootResultResponse;
import com.comment.webcut.module.shoot.dto.response.ShootResultResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestController
@RequestMapping("/api/v1/rooms/{roomCode}")
@RequiredArgsConstructor
public class ShootController implements ShootControllerDocs {

	private final ShootService shootService;

	@Override
	@PostMapping("/cuts")
	public Response<CaptureCutResponse> uploadCaptureCut(
		@PathVariable
		String roomCode,
		@Login
		UUID memberId,
		@RequestParam("image")
		MultipartFile image) {
		log.info("POST /api/v1/rooms/{}/cuts - Uploading original capture cut for member={}", roomCode, memberId);

		CaptureCutResponse response = shootService.uploadCaptureCut(roomCode, memberId, image);
		log.info("POST /api/v1/rooms/{}/cuts - Uploaded cutIndex={}", roomCode, response.cutIndex());

		return Response.create("촬영 이미지가 업로드되었습니다.", response);
	}

	@Override
	@PostMapping("/cuts/enhance")
	public Response<CaptureCutResponse> uploadCaptureCutWithEnhance(
		@PathVariable
		String roomCode,
		@Login
		UUID memberId,
		@RequestParam("image")
		MultipartFile image) {
		log.info("POST /api/v1/rooms/{}/cuts/enhance - Uploading enhanced capture cut for member={}", roomCode,
			memberId);

		CaptureCutResponse response = shootService.uploadCaptureCutWithEnhance(roomCode, memberId, image);
		log.info("POST /api/v1/rooms/{}/cuts/enhance - Uploaded enhanced cutIndex={}", roomCode, response.cutIndex());

		return Response.create("화질 향상된 이미지가 업로드되었습니다.", response);
	}

	@Override
	@GetMapping("/cuts")
	public Response<CaptureCutResponse> getLatestCaptureCut(@PathVariable
	String roomCode) {
		log.info("GET /api/v1/rooms/{}/cuts - Fetching latest capture cut", roomCode);

		CaptureCutResponse response = shootService.getLatestCaptureCut(roomCode);
		log.info("GET /api/v1/rooms/{}/cuts - Found cutIndex={}", roomCode, response.cutIndex());

		return Response.ok("촬영 이미지를 조회했습니다.", response);
	}

	@Override
	@PostMapping("/complete/image")
	public Response<ShootResultResponse> uploadFinalImage(
		@PathVariable
		String roomCode,
		@Login
		UUID memberId,
		@RequestParam("finalImage")
		MultipartFile finalImage) {
		log.info("POST /api/v1/rooms/{}/complete/image - Uploading final image for member={}", roomCode, memberId);

		ShootResultResponse response = shootService.uploadFinalImage(roomCode, memberId, finalImage);
		log.info("POST /api/v1/rooms/{}/complete/image - Uploaded resultId={}", roomCode, response.resultId());

		return Response.create("최종 이미지가 업로드되었습니다.", response);
	}

	@Override
	@PostMapping("/complete/timelapse")
	public Response<ShootResultResponse> uploadTimelapse(
		@PathVariable
		String roomCode,
		@Login
		UUID memberId,
		@RequestParam("timelapse")
		MultipartFile timelapse) {
		log.info("POST /api/v1/rooms/{}/complete/timelapse - Uploading timelapse for member={}", roomCode, memberId);

		ShootResultResponse response = shootService.uploadTimelapse(roomCode, memberId, timelapse);
		log.info("POST /api/v1/rooms/{}/complete/timelapse - Uploaded resultId={}", roomCode, response.resultId());

		return Response.create("타임랩스가 업로드되었습니다.", response);
	}

	@Override
	@GetMapping("/result")
	public Response<RoomShootResultResponse> getShootResult(@PathVariable
	String roomCode) {
		log.info("GET /api/v1/rooms/{}/result - Fetching shoot result", roomCode);

		RoomShootResultResponse response = shootService.getShootResultByRoom(roomCode);
		log.info("GET /api/v1/rooms/{}/result - Found {} participant results", roomCode,
			response.participants().size());

		return Response.ok("최종 결과물을 조회했습니다.", response);
	}

	@Override
	@GetMapping("/result/me")
	public Response<ShootResultResponse> getMyShootResult(
		@PathVariable
		String roomCode,
		@Login
		UUID memberId) {
		log.info("GET /api/v1/rooms/{}/result/me - Fetching my shoot result for member={}", roomCode, memberId);

		ShootResultResponse response = shootService.getMyShootResult(roomCode, memberId);
		log.info("GET /api/v1/rooms/{}/result/me - Found result={}", roomCode, response != null);

		return Response.ok("내 결과물을 조회했습니다.", response);
	}
}
