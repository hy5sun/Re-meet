package com.comment.webcut.module.signaling.handler;

import jakarta.annotation.PostConstruct;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import com.comment.webcut.module.signaling.application.SignalingService;
import com.comment.webcut.module.signaling.domain.DisconnectInfo;
import com.comment.webcut.module.signaling.domain.JoinResult;
import com.comment.webcut.module.signaling.domain.KickResult;
import com.comment.webcut.module.signaling.dto.request.GenericEventRequest;
import com.comment.webcut.module.signaling.dto.request.JoinRoomRequest;
import com.comment.webcut.module.signaling.dto.request.KickParticipantRequest;
import com.comment.webcut.module.signaling.dto.request.MoveCoordinateRequest;
import com.comment.webcut.module.signaling.dto.request.ReadyStatusRequest;
import com.comment.webcut.module.signaling.dto.request.ResizeDimensionRequest;
import com.comment.webcut.module.signaling.dto.request.SignalMessage;
import com.comment.webcut.module.signaling.dto.request.ZIndexUpdateRequest;
import com.comment.webcut.module.signaling.dto.response.JoinAckResponse;
import com.comment.webcut.module.signaling.dto.response.UserDisconnectedEvent;
import com.comment.webcut.module.signaling.dto.response.UserJoinedEvent;
import com.comment.webcut.module.signaling.dto.response.UserKickedEvent;
import com.comment.webcut.module.signaling.dto.response.UserReconnectedEvent;
import com.corundumstudio.socketio.AckRequest;
import com.corundumstudio.socketio.SocketIOClient;
import com.corundumstudio.socketio.SocketIOServer;
import com.corundumstudio.socketio.annotation.OnConnect;
import com.corundumstudio.socketio.annotation.OnDisconnect;
import com.corundumstudio.socketio.annotation.OnEvent;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "socketio.enabled", havingValue = "true", matchIfMissing = true)
public class SignalingEventHandler {

	private final SocketIOServer socketIOServer;
	private final SignalingService signalingService;

	@PostConstruct
	public void initialize() {
		var namespace = socketIOServer.addNamespace("/ws-signaling");
		namespace.addListeners(this);
		log.info("Signaling namespace '/ws-signaling' initialized with listeners");
	}

	@OnConnect
	public void onConnect(SocketIOClient client) {
		String sessionId = client.getSessionId().toString();
		log.info("Client connected: sessionId={}, transport={}", sessionId, client.getTransport());
	}

	@OnDisconnect
	public void onDisconnect(SocketIOClient client) {
		String sessionId = client.getSessionId().toString();
		log.info("Client disconnected: sessionId={}", sessionId);

		DisconnectInfo info = signalingService.handleDisconnect(sessionId);
		if (info != null) {
			UserDisconnectedEvent event = new UserDisconnectedEvent(
				info.getUserId(),
				info.getNickname(),
				"CONNECTION_LOST");
			broadcastToRoom(info.getRoomCode(), "user-disconnected", event);
			log.info("Broadcasted user-disconnected: roomCode={}, userId={}", info.getRoomCode(), info.getUserId());
		}
	}

	@OnEvent("join")
	public void onJoin(SocketIOClient client, JoinRoomRequest request, AckRequest ackRequest) {
		String sessionId = client.getSessionId().toString();
		log.info("JOIN event: roomCode={}, userId={}, nickname={}",
			request.getRoomCode(), request.getUserId(), request.getNickname());

		try {
			JoinResult result = signalingService.joinRoom(request, sessionId, client);

			switch (result.getStatus()) {
				case SUCCESS -> {
					JoinAckResponse ack = JoinAckResponse.success(
						"입장 성공",
						result.getParticipants(),
						result.getCurrentStage(),
						result.getLayers());
					sendAck(ackRequest, ack);

					UserJoinedEvent event = new UserJoinedEvent(request.getUserId(), request.getNickname());
					broadcastToRoomExcept(request.getRoomCode(), "user-joined", event, client);
				}
				case RECONNECTED -> {
					JoinAckResponse ack = JoinAckResponse.success(
						"재연결 성공",
						result.getParticipants(),
						result.getCurrentStage(),
						result.getLayers());
					sendAck(ackRequest, ack);

					UserReconnectedEvent event = new UserReconnectedEvent(request.getUserId(), request.getNickname());
					broadcastToRoomExcept(request.getRoomCode(), "user-reconnected", event, client);
				}
				case ROOM_NOT_FOUND -> {
					JoinAckResponse ack = JoinAckResponse.error("ROOM_NOT_FOUND", "존재하지 않는 방입니다.");
					sendAck(ackRequest, ack);
				}
				case ROOM_FULL -> {
					JoinAckResponse ack = JoinAckResponse.error("ROOM_FULL", "방 인원이 가득 찼습니다.");
					sendAck(ackRequest, ack);
				}
				case INVALID_ROOM_STATUS -> {
					JoinAckResponse ack = JoinAckResponse.error("INVALID_ROOM_STATUS", "현재 입장할 수 없는 방입니다.");
					sendAck(ackRequest, ack);
				}
			}
		} catch (Exception e) {
			log.error("Error in JOIN event: {}", e.getMessage(), e);
			JoinAckResponse ack = JoinAckResponse.error("INTERNAL_ERROR", "서버 오류가 발생했습니다.");
			sendAck(ackRequest, ack);
		}
	}

	@OnEvent("kick")
	public void onKick(SocketIOClient client, KickParticipantRequest request, AckRequest ackRequest) {
		log.info("KICK event: roomCode={}, requester={}, target={}",
			request.getRoomCode(), request.getRequesterId(), request.getTargetUserId());

		try {
			KickResult result = signalingService.kickParticipant(request);

			switch (result.getStatus()) {
				case SUCCESS -> {
					sendAck(ackRequest, true);

					UserKickedEvent event = new UserKickedEvent(
						result.getTargetUserId(),
						result.getTargetNickname());
					broadcastToRoom(request.getRoomCode(), "user-kicked", event);

					SocketIOClient targetClient = result.getTargetClient();
					if (targetClient != null && targetClient.isChannelOpen()) {
						targetClient.disconnect();
					}
				}
				case ROOM_NOT_FOUND, NOT_HOST, TARGET_NOT_FOUND -> sendAck(ackRequest, false);
			}
		} catch (Exception e) {
			log.error("Error in KICK event: {}", e.getMessage(), e);
			sendAck(ackRequest, false);
		}
	}

	@OnEvent("offer")
	public void onOffer(SocketIOClient client, SignalMessage message, AckRequest ackRequest) {
		handleSignalEvent("offer", message, ackRequest);
	}

	@OnEvent("answer")
	public void onAnswer(SocketIOClient client, SignalMessage message, AckRequest ackRequest) {
		handleSignalEvent("answer", message, ackRequest);
	}

	@OnEvent("ice-candidate")
	public void onIceCandidate(SocketIOClient client, SignalMessage message, AckRequest ackRequest) {
		handleSignalEvent("ice-candidate", message, ackRequest);
	}

	@OnEvent("ready")
	public void onReady(SocketIOClient client, ReadyStatusRequest request, AckRequest ackRequest) {
		log.info("READY event: roomCode={}, userId={}, ready={}",
			request.getRoomCode(), request.getUserId(), request.getReady());

		try {
			signalingService.updateReadyStatus(request);
			broadcastToRoom(request.getRoomCode(), "ready-updated", request);
			sendAck(ackRequest, true);
		} catch (Exception e) {
			log.error("Error in READY event: {}", e.getMessage(), e);
			sendAck(ackRequest, false);
		}
	}

	@OnEvent("z-index")
	public void onZIndex(SocketIOClient client, ZIndexUpdateRequest request, AckRequest ackRequest) {
		if (request.getLayers() == null || request.getLayers().isEmpty()) {
			log.warn("Z-INDEX event: roomCode={}, userId={} - layers is null or empty",
				request.getRoomCode(), request.getUserId());
			sendAck(ackRequest, false);
			return;
		}

		log.info("Z-INDEX event: roomCode={}, userId={}, layerCount={}",
			request.getRoomCode(), request.getUserId(), request.getLayers().size());

		try {
			signalingService.updateLayerOrder(request);
			broadcastToRoomExcept(request.getRoomCode(), "z-index-updated", request, client);
			sendAck(ackRequest, true);
		} catch (Exception e) {
			log.error("Error in Z-INDEX event: {}", e.getMessage(), e);
			sendAck(ackRequest, false);
		}
	}

	@OnEvent("move")
	public void onMove(SocketIOClient client, MoveCoordinateRequest request, AckRequest ackRequest) {
		log.debug("MOVE event: roomCode={}, userId={}, x={}, y={}",
			request.getRoomCode(), request.getUserId(), request.getX(), request.getY());

		try {
			signalingService.updateCoordinates(request);
			broadcastToRoomExcept(request.getRoomCode(), "move-updated", request, client);
			sendAck(ackRequest, true);
		} catch (Exception e) {
			log.error("Error in MOVE event: {}", e.getMessage(), e);
			sendAck(ackRequest, false);
		}
	}

	@OnEvent("resize")
	public void onResize(SocketIOClient client, ResizeDimensionRequest request, AckRequest ackRequest) {
		log.debug("RESIZE event: roomCode={}, userId={}, width={}, height={}",
			request.getRoomCode(), request.getUserId(), request.getWidth(), request.getHeight());

		try {
			signalingService.updateSize(
				request.getRoomCode(),
				request.getUserId(),
				request.getWidth(),
				request.getHeight());
			broadcastToRoomExcept(request.getRoomCode(), "resize-updated", request, client);
			sendAck(ackRequest, true);
		} catch (Exception e) {
			log.error("Error in RESIZE event: {}", e.getMessage(), e);
			sendAck(ackRequest, false);
		}
	}

	@OnEvent("send-to")
	public void onSendTo(SocketIOClient client, GenericEventRequest request, AckRequest ackRequest) {
		log.info("SEND-TO event: roomCode={}, sender={}, target={}, eventType={}",
			request.getRoomCode(), request.getSenderId(), request.getTargetId(), request.getEventType());

		try {
			signalingService.forwardGenericEvent(request);
			sendAck(ackRequest, true);
		} catch (Exception e) {
			log.error("Error in SEND-TO event: {}", e.getMessage(), e);
			sendAck(ackRequest, false);
		}
	}

	@OnEvent("send-all")
	public void onSendAll(SocketIOClient client, GenericEventRequest request, AckRequest ackRequest) {
		log.info("SEND-ALL event: roomCode={}, sender={}, eventType={}",
			request.getRoomCode(), request.getSenderId(), request.getEventType());

		try {
			// stage-change 이벤트면 Redis에 저장
			if ("stage-change".equals(request.getEventType())) {
				signalingService.handleStageChange(request.getRoomCode(), request.getPayload());
			}

			broadcastToRoom(request.getRoomCode(), request.getEventType(), request);
			sendAck(ackRequest, true);
		} catch (Exception e) {
			log.error("Error in SEND-ALL event: {}", e.getMessage(), e);
			sendAck(ackRequest, false);
		}
	}

	@OnEvent("send-others")
	public void onSendOthers(SocketIOClient client, GenericEventRequest request, AckRequest ackRequest) {
		log.info("SEND-OTHERS event: roomCode={}, sender={}, eventType={}",
			request.getRoomCode(), request.getSenderId(), request.getEventType());

		try {
			broadcastToRoomExcept(request.getRoomCode(), request.getEventType(), request, client);
			sendAck(ackRequest, true);
		} catch (Exception e) {
			log.error("Error in SEND-OTHERS event: {}", e.getMessage(), e);
			sendAck(ackRequest, false);
		}
	}

	private void handleSignalEvent(String eventType, SignalMessage message, AckRequest ackRequest) {
		log.info("{} event: roomCode={}, sender={}, target={}",
			eventType.toUpperCase(), message.getRoomCode(), message.getSenderId(), message.getTargetId());

		try {
			signalingService.forwardSignal(message, eventType);
			sendAck(ackRequest, true);
		} catch (Exception e) {
			log.error("Error in {} event: {}", eventType.toUpperCase(), e.getMessage(), e);
			sendAck(ackRequest, false);
		}
	}

	private void broadcastToRoom(String roomCode, String eventName, Object data) {
		socketIOServer
			.getNamespace("/ws-signaling")
			.getRoomOperations(roomCode)
			.sendEvent(eventName, data);
	}

	private void broadcastToRoomExcept(String roomCode, String eventName, Object data, SocketIOClient excludeClient) {
		socketIOServer
			.getNamespace("/ws-signaling")
			.getRoomOperations(roomCode)
			.sendEvent(eventName, excludeClient, data);
	}

	private void sendAck(AckRequest ackRequest, boolean success) {
		if (ackRequest.isAckRequested()) {
			ackRequest.sendAckData(success);
		}
	}

	private void sendAck(AckRequest ackRequest, Object payload) {
		if (ackRequest.isAckRequested()) {
			ackRequest.sendAckData(payload);
		}
	}
}
