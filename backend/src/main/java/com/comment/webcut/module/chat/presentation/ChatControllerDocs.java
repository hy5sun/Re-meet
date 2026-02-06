package com.comment.webcut.module.chat.presentation;

import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.chat.dto.request.CreateChatSessionRequest;
import com.comment.webcut.module.chat.dto.request.SendMessageRequest;
import com.comment.webcut.module.chat.dto.response.ChatMessageResponse;
import com.comment.webcut.module.chat.dto.response.ChatSessionResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "챗봇 API", description = "채팅/페르소나 대화 API")
public interface ChatControllerDocs {

	@Operation(summary = "채팅방 입장 (세션 생성/조회)", description = "오늘 날짜로 해당 페르소나와의 채팅 세션이 있으면 불러오고, 없으면 새로 생성합니다.")
	@ApiResponses(value = {
			@ApiResponse(responseCode = "200", description = "요청 성공 (기존 세션 반환 또는 신규 생성)"),
			@ApiResponse(responseCode = "400", description = "잘못된 요청 (필수 값 누락, 유효성 검증 실패 등)"),
			@ApiResponse(responseCode = "401", description = "인증 실패 (로그인 필요)"),
			@ApiResponse(responseCode = "404", description = "회원 또는 아바타를 찾을 수 없음"),
			@ApiResponse(responseCode = "500", description = "서버 내부 오류")
	})
	ResponseEntity<Response<ChatSessionResponse>> enterSession(
			@Parameter(hidden = true) @Login UUID memberId,
			@RequestBody CreateChatSessionRequest request);

	@Operation(summary = "메시지 전송", description = "사용자가 메시지를 보내고 AI(페르소나)의 응답을 받습니다.")
	@ApiResponses(value = {
			@ApiResponse(responseCode = "200", description = "메시지 전송 및 AI 응답 수신 성공"),
			@ApiResponse(responseCode = "400", description = "잘못된 요청 (메시지 내용 없음, 목적 불분명 등)"),
			@ApiResponse(responseCode = "401", description = "인증 실패 (로그인 필요)"),
			@ApiResponse(responseCode = "403", description = "권한 없음 (본인의 세션이 아님)"),
			@ApiResponse(responseCode = "404", description = "회원 또는 채팅 세션을 찾을 수 없음"),
			@ApiResponse(responseCode = "500", description = "서버 내부 오류"),
			@ApiResponse(responseCode = "503", description = "AI 서비스 연결 실패")
	})
	ResponseEntity<Response<ChatMessageResponse>> sendMessage(
			@Parameter(hidden = true) @Login UUID memberId,
			@PathVariable UUID sessionId,
			@RequestBody SendMessageRequest request);
}
