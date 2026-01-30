package com.comment.webcut.module.signaling.handler;

import jakarta.annotation.PostConstruct;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import com.comment.webcut.module.signaling.application.SignalingService;
import com.comment.webcut.module.signaling.dto.request.GenericEventRequest;
import com.comment.webcut.module.signaling.dto.request.JoinRoomRequest;
import com.comment.webcut.module.signaling.dto.request.MoveCoordinateRequest;
import com.comment.webcut.module.signaling.dto.request.ReadyStatusRequest;
import com.comment.webcut.module.signaling.dto.request.SignalMessage;
import com.comment.webcut.module.signaling.dto.request.ZIndexUpdateRequest;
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
		signalingService.removeSession(sessionId);
		log.info("Client disconnected: sessionId={}", sessionId);
	}

	@OnEvent("join")
	public void onJoin(SocketIOClient client, JoinRoomRequest request, AckRequest ackRequest) {
		String sessionId = client.getSessionId().toString();
		log.info("JOIN event: roomCode={}, userId={}, nickname={}",
			request.getRoomCode(), request.getUserId(), request.getNickname());

		try {
			signalingService.joinRoom(request, sessionId, client);

			int participantCount = signalingService.getRoomParticipantCount(request.getRoomCode());
			log.info("Room participant count: {}", participantCount);

			broadcastToRoom(request.getRoomCode(), "user-joined", request);
			sendAck(ackRequest, true);
		} catch (Exception e) {
			log.error("Error in JOIN event: {}", e.getMessage(), e);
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
}
