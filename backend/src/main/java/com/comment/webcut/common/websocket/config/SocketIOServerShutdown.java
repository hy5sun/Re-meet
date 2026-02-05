package com.comment.webcut.common.websocket.config;

import jakarta.annotation.PreDestroy;

import org.springframework.stereotype.Component;

import com.corundumstudio.socketio.SocketIOServer;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class SocketIOServerShutdown {

	private final SocketIOServer socketIOServer;

	@PreDestroy
	public void stopSocketIOServer() {
		if (socketIOServer != null) {
			socketIOServer.stop();
			log.info("Socket.IO server stopped");
		}
	}
}
