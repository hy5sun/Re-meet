package com.comment.webcut.module.shoot.presentation;

import java.util.UUID;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.shoot.dto.response.CaptureCutResponse;
import com.comment.webcut.module.shoot.dto.response.RoomShootResultResponse;
import com.comment.webcut.module.shoot.dto.response.ShootResultResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "Shoot", description = "촬영 결과물 관리 API - 중간 결과물, 최종 결과물 업로드 및 조회")
public interface ShootControllerDocs {

	@Operation(summary = "중간 결과물 업로드 (원본)", description = """
		촬영한 이미지를 원본 그대로 업로드합니다.

		- 방장만 업로드할 수 있습니다.
		- 다시 촬영 시 새로운 cutIndex로 저장됩니다 (히스토리 유지).
		- 빠른 저장을 위해 AI 업스케일링 없이 원본을 저장합니다.
		- 재촬영 시 빠른 피드백을 위해 이 API를 사용하세요.
		""")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "201", description = "업로드 성공", content = @Content(mediaType = "application/json", schema = @Schema(implementation = CaptureCutResponse.class))),
		@ApiResponse(responseCode = "400", description = "잘못된 요청 (파일 형식 오류 등)", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
				"status": 400,
				"code": "INVALID_FILE_TYPE",
				"message": "허용되지 않는 파일 형식입니다."
			}
			"""))),
		@ApiResponse(responseCode = "401", description = "인증 필요"),
		@ApiResponse(responseCode = "403", description = "방장만 업로드 가능"),
		@ApiResponse(responseCode = "404", description = "방을 찾을 수 없음", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
				"status": 404,
				"code": "ROOM_NOT_FOUND",
				"message": "존재하지 않는 방입니다."
			}
			""")))
	})
	Response<CaptureCutResponse> uploadCaptureCut(
		@Parameter(description = "방 코드", required = true, example = "123456") @PathVariable
		String roomCode,
		@Parameter(hidden = true) @Login
		UUID memberId,
		@Parameter(description = "촬영 이미지 파일", required = true) @RequestParam("image")
		MultipartFile image);

	@Operation(summary = "중간 결과물 업로드 (화질 향상)", description = """
		촬영한 이미지를 AI 업스케일링하여 업로드합니다.

		- 방장만 업로드할 수 있습니다.
		- Gemini AI를 통해 이미지 화질을 향상시킵니다.
		- 마음에 드는 사진을 선택했을 때 사용하세요.
		- WebSocket으로 처리 상태를 브로드캐스트합니다:
		  - `cut-processing`: 화질 향상 진행 중
		  - `cut-enhanced`: 화질 향상 완료
		""")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "201", description = "업로드 성공", content = @Content(mediaType = "application/json", schema = @Schema(implementation = CaptureCutResponse.class))),
		@ApiResponse(responseCode = "400", description = "잘못된 요청 (파일 형식 오류 등)", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
				"status": 400,
				"code": "INVALID_FILE_TYPE",
				"message": "허용되지 않는 파일 형식입니다."
			}
			"""))),
		@ApiResponse(responseCode = "401", description = "인증 필요"),
		@ApiResponse(responseCode = "403", description = "방장만 업로드 가능"),
		@ApiResponse(responseCode = "404", description = "방을 찾을 수 없음", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
				"status": 404,
				"code": "ROOM_NOT_FOUND",
				"message": "존재하지 않는 방입니다."
			}
			""")))
	})
	Response<CaptureCutResponse> uploadCaptureCutWithEnhance(
		@Parameter(description = "방 코드", required = true, example = "123456") @PathVariable
		String roomCode,
		@Parameter(hidden = true) @Login
		UUID memberId,
		@Parameter(description = "촬영 이미지 파일", required = true) @RequestParam("image")
		MultipartFile image);

	@Operation(summary = "중간 결과물 조회", description = """
		가장 최신 촬영 이미지를 조회합니다.

		- 방의 가장 최근 촬영 이미지를 반환합니다.
		- 다른 참가자들이 방장의 촬영 결과를 확인할 때 사용합니다.
		""")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "조회 성공", content = @Content(mediaType = "application/json", schema = @Schema(implementation = CaptureCutResponse.class))),
		@ApiResponse(responseCode = "404", description = "촬영된 이미지가 없음", content = @Content(mediaType = "application/json", examples = @ExampleObject(value = """
			{
				"status": 404,
				"code": "CAPTURE_CUT_NOT_FOUND",
				"message": "촬영된 이미지가 없습니다."
			}
			""")))
	})
	Response<CaptureCutResponse> getLatestCaptureCut(
		@Parameter(description = "방 코드", required = true, example = "123456") @PathVariable
		String roomCode);

	@Operation(summary = "최종 이미지 업로드", description = """
		꾸미기가 완료된 최종 이미지를 업로드합니다.

		- 모든 참가자가 각자 업로드할 수 있습니다.
		- 참가자별로 하나의 결과물이 저장됩니다.
		- 같은 참가자가 다시 업로드하면 기존 이미지가 갱신됩니다.
		""")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "201", description = "업로드 성공", content = @Content(mediaType = "application/json", schema = @Schema(implementation = ShootResultResponse.class))),
		@ApiResponse(responseCode = "400", description = "잘못된 요청", content = @Content(mediaType = "application/json")),
		@ApiResponse(responseCode = "401", description = "인증 필요"),
		@ApiResponse(responseCode = "403", description = "방 참가자만 업로드 가능"),
		@ApiResponse(responseCode = "404", description = "방을 찾을 수 없음")
	})
	Response<ShootResultResponse> uploadFinalImage(
		@Parameter(description = "방 코드", required = true, example = "123456") @PathVariable
		String roomCode,
		@Parameter(hidden = true) @Login
		UUID memberId,
		@Parameter(description = "최종 이미지 파일", required = true) @RequestParam("finalImage")
		MultipartFile finalImage);

	@Operation(summary = "타임랩스 업로드", description = """
		촬영 과정 타임랩스 동영상을 업로드합니다.

		- 방장만 업로드할 수 있습니다.
		- 기존에 최종 이미지가 먼저 업로드된 경우 해당 레코드에 타임랩스가 추가됩니다.
		- 이미지보다 먼저 업로드해도 됩니다.
		""")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "201", description = "업로드 성공", content = @Content(mediaType = "application/json", schema = @Schema(implementation = ShootResultResponse.class))),
		@ApiResponse(responseCode = "400", description = "잘못된 요청", content = @Content(mediaType = "application/json")),
		@ApiResponse(responseCode = "401", description = "인증 필요"),
		@ApiResponse(responseCode = "404", description = "방을 찾을 수 없음")
	})
	Response<ShootResultResponse> uploadTimelapse(
		@Parameter(description = "방 코드", required = true, example = "123456") @PathVariable
		String roomCode,
		@Parameter(hidden = true) @Login
		UUID memberId,
		@Parameter(description = "타임랩스 동영상 파일", required = true) @RequestParam("timelapse")
		MultipartFile timelapse);

	@Operation(summary = "최종 결과물 조회 (전체)", description = """
		방의 모든 참가자 최종 결과물을 조회합니다.

		- 해당 방의 전체 참가자 결과물과 타임랩스를 반환합니다.
		- 모든 참가자가 조회할 수 있습니다.
		""")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "조회 성공", content = @Content(mediaType = "application/json", schema = @Schema(implementation = RoomShootResultResponse.class))),
		@ApiResponse(responseCode = "404", description = "방을 찾을 수 없음")
	})
	Response<RoomShootResultResponse> getShootResult(
		@Parameter(description = "방 코드", required = true, example = "123456") @PathVariable
		String roomCode);

	@Operation(summary = "내 최종 결과물 조회", description = """
		방에서 내가 업로드한 최종 결과물을 조회합니다.

		- 본인이 업로드한 결과물만 반환합니다.
		- 결과물이 없으면 data가 null로 반환됩니다.
		""")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "조회 성공", content = @Content(mediaType = "application/json", schema = @Schema(implementation = ShootResultResponse.class))),
		@ApiResponse(responseCode = "404", description = "방을 찾을 수 없음")
	})
	Response<ShootResultResponse> getMyShootResult(
		@Parameter(description = "방 코드", required = true, example = "123456") @PathVariable
		String roomCode,
		@Parameter(hidden = true) @Login
		UUID memberId);
}
