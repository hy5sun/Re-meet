package com.comment.webcut.module.room.presentation;

import static com.comment.webcut.common.exception.value.ErrorCode.ROOM_NOT_FOUND;

import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.room.application.RoomService;
import com.comment.webcut.module.room.dto.request.CreateRoomRequest;
import com.comment.webcut.module.room.dto.response.RoomResponse;
import com.comment.webcut.module.signaling.application.SignalingService;
import com.comment.webcut.module.signaling.dto.response.RoomSessionResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestController
@RequestMapping("/api/v1/rooms")
@RequiredArgsConstructor
public class RoomController implements RoomControllerDocs {

	private final RoomService roomService;
	private final SignalingService signalingService;

	@Override
	@PostMapping
	public Response<RoomResponse> createRoom(
		@Login
		UUID memberId,
		@Valid @RequestBody
		CreateRoomRequest request) {
		log.info("POST /api/v1/rooms - Request: {}, memberId={}", request, memberId);

		RoomResponse roomResponse = roomService.createRoom(memberId, request);
		log.info(
			"POST /api/v1/rooms - Response: roomCode={}, roomId={}",
			roomResponse.roomCode(),
			roomResponse.id());
		return Response.create("방이 생성되었습니다.", roomResponse);
	}

	@Override
	@GetMapping("/{roomCode}")
	public Response<RoomResponse> getRoomByCode(@PathVariable
	String roomCode) {
		log.info("GET /api/v1/rooms/{} - Request received", roomCode);
		RoomResponse roomResponse = roomService.getRoomByCode(roomCode);
		log.info("GET /api/v1/rooms/{} - Response: roomId={}", roomCode, roomResponse.id());
		return Response.ok("방 정보를 조회했습니다.", roomResponse);
	}

	@GetMapping("/{roomCode}/session")
	public Response<RoomSessionResponse> getRoomSession(@PathVariable
	String roomCode) {
		log.info("GET /api/v1/rooms/{}/session - Request received", roomCode);
		RoomSessionResponse sessionResponse = signalingService.getRoomSessionInfo(roomCode);
		if (sessionResponse == null) {
			log.warn("GET /api/v1/rooms/{}/session - Room not found", roomCode);
			throw new BusinessException(ROOM_NOT_FOUND);
		}
		log.info("GET /api/v1/rooms/{}/session - Response: participants={}", roomCode,
			sessionResponse.getParticipants() != null ? sessionResponse.getParticipants().size() : 0);
		return Response.ok("방 세션 정보를 조회했습니다.", sessionResponse);
	}
}
