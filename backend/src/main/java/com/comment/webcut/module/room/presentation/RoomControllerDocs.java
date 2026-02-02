package com.comment.webcut.module.room.presentation;

import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.room.dto.request.CreateRoomRequest;
import com.comment.webcut.module.room.dto.response.RoomResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "Room", description = "촬영 방 관리 API - 방 생성, 조회, 입장, 퇴장 등의 기능을 제공합니다.")
public interface RoomControllerDocs {

	@Operation(summary = "촬영 방 생성", description = """
		새로운 촬영 방을 생성하고 호스트로 입장합니다.

		- 방 코드가 자동 생성되며, 이 코드를 통해 다른 참가자가 입장할 수 있습니다.
		- 호스트는 방 생성 시 아바타 영상과 배경 프리뷰를 선택할 수 있습니다.
		- 촬영 컷 수는 1컷으로 설정합니다.
		""")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "201", description = "방 생성 성공", content = @Content(mediaType = "application/json", schema = @Schema(implementation = RoomResponse.class))),
		@ApiResponse(responseCode = "400", description = "잘못된 요청 (유효성 검증 실패)", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
				"status": 400,
				"code": "INVALID_INPUT_VALUE",
				"message": "올바르지 않은 입력값입니다.",
				"errors": [
					{
						"field": "totalCuts",
						"value": "0",
						"reason": "촬영 컷 수는 최소 1 이상이어야 합니다."
					}
				]
			}
			"""))),
		@ApiResponse(responseCode = "401", description = "인증 실패 (로그인 필요)")
	})
	Response<RoomResponse> createRoom(
		@Parameter(hidden = true) @Login
		UUID memberId,
		@Parameter(description = "방 생성 요청 정보", required = true, schema = @Schema(implementation = CreateRoomRequest.class)) @Valid @RequestBody
		CreateRoomRequest request);

	@Operation(summary = "방 정보 조회", description = """
		방 코드로 방 정보 및 참가자 상태를 조회합니다.

		- 방의 현재 상태(대기중, 촬영중, 완료 등)를 확인할 수 있습니다.
		- 모든 참가자의 준비 상태와 연결 상태를 확인할 수 있습니다.
		""")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "조회 성공", content = @Content(mediaType = "application/json", schema = @Schema(implementation = RoomResponse.class))),
		@ApiResponse(responseCode = "404", description = "해당 방 코드의 방을 찾을 수 없음", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
				"status": 404,
				"code": "ROOM_NOT_FOUND",
				"message": "존재하지 않는 방입니다."
			}
			""")))
	})
	Response<RoomResponse> getRoomByCode(
		@Parameter(description = "조회할 방의 고유 코드", required = true, example = "123456") @PathVariable
		String roomCode);
}
