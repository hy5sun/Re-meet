package com.comment.webcut.module.shoot.presentation;

import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.shoot.application.ShootService;
import com.comment.webcut.module.shoot.dto.response.ShootResultResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestController
@RequestMapping("/api/v1/me/album")
@RequiredArgsConstructor
public class AlbumController implements AlbumControllerDocs {

	private final ShootService shootService;

	@Override
	@GetMapping
	public Response<List<ShootResultResponse>> getMyAlbum(
		@Login
		UUID memberId,
		@RequestParam(defaultValue = "1")
		int page,
		@RequestParam(defaultValue = "10")
		int size) {
		log.info("GET /api/v1/me/album - memberId={}, page={}, size={}", memberId, page, size);

		List<ShootResultResponse> response = shootService.getAlbumByMember(memberId, page, size);
		log.info("GET /api/v1/me/album - Found {} results", response.size());

		return Response.ok("앨범을 조회했습니다.", response);
	}
}
