package com.comment.webcut.common.storage.presentation;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "파일 API", description = "파일 업로드/서빙 관련 기능입니다. (Local/GCS)")
public interface FileControllerDocs {

	@Operation(summary = "파일 조회", description = "저장된 파일을 상대 경로로 조회하여 반환합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "파일 조회 성공"),
		@ApiResponse(responseCode = "404", description = "파일을 찾을 수 없음")
	})
	ResponseEntity<Resource> serveFile(HttpServletRequest request);

	@Operation(summary = "파일 업로드", description = "파일을 업로드하고 저장된 상대 경로를 반환합니다.")
	@ApiResponses(value = {
		@ApiResponse(responseCode = "200", description = "파일 업로드 성공"),
		@ApiResponse(responseCode = "400", description = "잘못된 파일 요청 (빈 파일, 크기 초과, Content-Type/확장자 불일치)"),
		@ApiResponse(responseCode = "500", description = "파일 저장 실패")
	})
	ResponseEntity<String> uploadFile(org.springframework.web.multipart.MultipartFile file, String dir);
}
