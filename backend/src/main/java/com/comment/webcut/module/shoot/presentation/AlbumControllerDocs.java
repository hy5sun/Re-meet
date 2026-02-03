package com.comment.webcut.module.shoot.presentation;

import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.RequestParam;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.shoot.dto.response.ShootResultResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "Album", description = "앨범 API - 마이페이지에서 최종 결과물 조회")
public interface AlbumControllerDocs {

	@Operation(summary = "내 앨범 조회", description = """
		마이페이지에서 로그인한 회원의 모든 최종 결과물을 조회합니다.

		- 토큰에서 회원 정보를 추출하여 조회합니다.
		- 해당 회원이 참여한 모든 방의 최종 결과물을 반환합니다.
		- 페이지네이션을 지원합니다.
		""")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "조회 성공", content = @Content(mediaType = "application/json", schema = @Schema(implementation = ShootResultResponse.class))),
		@ApiResponse(responseCode = "401", description = "인증 필요")
	})
	Response<List<ShootResultResponse>> getMyAlbum(
		@Parameter(hidden = true) @Login
		UUID memberId,
		@Parameter(description = "페이지 번호 (1부터 시작)", example = "1") @RequestParam(defaultValue = "1")
		int page,
		@Parameter(description = "페이지 크기", example = "10") @RequestParam(defaultValue = "10")
		int size);
}
