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
import io.swagger.v3.oas.annotations.tags.Tag;

@Tag(name = "챗봇 API", description = "채팅/페르소나 대화 API")
public interface ChatControllerDocs {

	@Operation(summary = "채팅방 입장 (세션 생성/조회)", description = "오늘 날짜로 해당 페르소나와의 채팅 세션이 있으면 불러오고, 없으면 새로 생성합니다.")
	ResponseEntity<Response<ChatSessionResponse>> enterSession(
		@Parameter(hidden = true) @Login
		UUID memberId,
		@RequestBody
		CreateChatSessionRequest request);

	@Operation(summary = "메시지 전송", description = "사용자가 메시지를 보내고 AI(페르소나)의 응답을 받습니다.")
	ResponseEntity<Response<ChatMessageResponse>> sendMessage(
		@Parameter(hidden = true) @Login
		UUID memberId,
		@PathVariable
		UUID sessionId,
		@RequestBody
		SendMessageRequest request);
}
