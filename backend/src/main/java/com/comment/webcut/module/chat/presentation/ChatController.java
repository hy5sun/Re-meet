package com.comment.webcut.module.chat.presentation;

import java.util.UUID;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.comment.webcut.common.auth.annotation.Login;
import com.comment.webcut.common.web.response.Response;
import com.comment.webcut.module.chat.application.ChatService;
import com.comment.webcut.module.chat.dto.request.CreateChatSessionRequest;
import com.comment.webcut.module.chat.dto.request.SendMessageRequest;
import com.comment.webcut.module.chat.dto.response.ChatMessageResponse;
import com.comment.webcut.module.chat.dto.response.ChatSessionResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/chats")
@RequiredArgsConstructor
public class ChatController implements ChatControllerDocs {

	private final ChatService chatService;

	@Override
	@PostMapping("/sessions")
	public ResponseEntity<Response<ChatSessionResponse>> enterSession(
		@Login
		UUID memberId,
		@Valid @RequestBody
		CreateChatSessionRequest request) {

		ChatSessionResponse response = chatService.createOrGetSession(memberId, request);
		return ResponseEntity.ok(Response.ok("채팅 세션 입장 성공", response));
	}

	@Override
	@PostMapping("/sessions/{sessionId}/messages")
	public ResponseEntity<Response<ChatMessageResponse>> sendMessage(
		@Login
		UUID memberId,
		@PathVariable
		UUID sessionId,
		@Valid @RequestBody
		SendMessageRequest request) {

		ChatMessageResponse response = chatService.processMessage(memberId, sessionId, request);
		return ResponseEntity.ok(Response.ok("메시지 전송 성공", response));
	}
}
