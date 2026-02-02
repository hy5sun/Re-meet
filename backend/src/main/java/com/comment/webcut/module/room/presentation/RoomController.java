package com.comment.webcut.module.room.presentation;

import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.room.application.RoomService;
import com.comment.webcut.module.room.dto.request.CreateRoomRequest;
import com.comment.webcut.module.room.dto.response.RoomResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestController
@RequestMapping("/api/v1/rooms")
@RequiredArgsConstructor
public class RoomController implements RoomControllerDocs {

	private final RoomService roomService;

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
}
