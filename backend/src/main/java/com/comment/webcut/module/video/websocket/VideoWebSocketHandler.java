package com.comment.webcut.module.video.websocket;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import com.comment.webcut.module.video.domain.value.VideoStatus;
import com.comment.webcut.module.video.dto.VideoWebSocketMessage;
import com.comment.webcut.module.video.infrastructure.VideoRepository;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class VideoWebSocketHandler extends TextWebSocketHandler {

	private final Map<UUID, WebSocketSession> sessions = new ConcurrentHashMap<>();
	private final VideoRepository videoRepository;
	private final ObjectMapper objectMapper;

	@Override
	public void afterConnectionEstablished(WebSocketSession session) throws Exception {
		UUID videoId = extractVideoId(session);
		if (videoId == null) {
			session.close(CloseStatus.BAD_DATA.withReason("Invalid videoId"));
			return;
		}
		sessions.put(videoId, session);
		log.info("WebSocket connection established for videoId: {}", videoId);

		// 엣지 케이스: 이미 COMPLETED 또는 FAILED인 경우 즉시 푸시
		videoRepository.findById(videoId).ifPresent(video -> {
			if (video.getStatus() == VideoStatus.COMPLETED || video.getStatus() == VideoStatus.FAILED) {
				push(videoId, VideoWebSocketMessage.from(video));
			}
		});
	}

	@Override
	public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
		UUID videoId = extractVideoId(session);
		if (videoId != null) {
			sessions.remove(videoId);
			log.info("WebSocket connection closed for videoId: {}. Status: {}", videoId, status);
		}
	}

	@Override
	public void handleTransportError(WebSocketSession session, Throwable exception) throws Exception {
		log.error("WebSocket transport error for session " + session.getId(), exception);
	}

	public void push(UUID videoId, VideoWebSocketMessage message) {
		WebSocketSession session = sessions.get(videoId);
		if (session != null && session.isOpen()) {
			try {
				String payload = objectMapper.writeValueAsString(message);
				session.sendMessage(new TextMessage(payload));
				log.info("Pushed message to videoId: {}", videoId);
			} catch (IOException e) {
				log.error("Failed to send message to videoId: {}", videoId, e);
			}
		} else {
			log.warn("No active session found for videoId: {}", videoId);
		}
	}

	private UUID extractVideoId(WebSocketSession session) {
		try {
			String path = session.getUri().getPath();
			String videoIdStr = path.substring(path.lastIndexOf('/') + 1);
			return UUID.fromString(videoIdStr);
		} catch (Exception e) {
			log.error("Failed to extract videoId from session URI: {}", session.getUri());
			return null;
		}
	}
}
