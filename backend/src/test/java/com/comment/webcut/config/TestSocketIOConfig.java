package com.comment.webcut.config;

import static org.mockito.Mockito.mock;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

import com.corundumstudio.socketio.SocketIOServer;

@TestConfiguration
public class TestSocketIOConfig {

	@Bean
	@Primary
	public SocketIOServer socketIOServer() {
		return mock(SocketIOServer.class);
	}
}
