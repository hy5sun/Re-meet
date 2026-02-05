package com.comment.webcut.common.websocket.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.stereotype.Component;

import com.corundumstudio.socketio.Configuration;
import com.corundumstudio.socketio.SocketIOServer;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@ConditionalOnProperty(name = "socketio.enabled", havingValue = "true", matchIfMissing = true)
public class SocketIOConfig {

	@Value("${socketio.host:localhost}")
	private String host;

	@Value("${socketio.port:8092}")
	private Integer port;

	@Bean
	public SocketIOServer socketIOServer() {
		Configuration config = new Configuration();
		config.setHostname(host);
		config.setPort(port);

		// CORS 설정 - 프론트엔드 origin 허용
		// TODO: 어떤거 허용할지 코드리뷰받을때 물어보기
		config.setOrigin("*");

		// Socket.io 엔진 설정
		config.setTransports(
			com.corundumstudio.socketio.Transport.WEBSOCKET,
			com.corundumstudio.socketio.Transport.POLLING);

		// 연결 타임아웃 설정
		config.setPingTimeout(60000);
		config.setPingInterval(25000);

		log.info("Socket.IO server configured at {}:{}", host, port);

		return new SocketIOServer(config);
	}
}
