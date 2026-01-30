package com.comment.webcut.module.signaling.application;

import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.comment.webcut.module.room.application.RoomService;
import com.comment.webcut.module.signaling.dto.request.GenericEventRequest;
import com.comment.webcut.module.signaling.dto.request.JoinRoomRequest;
import com.comment.webcut.module.signaling.dto.request.MoveCoordinateRequest;
import com.comment.webcut.module.signaling.dto.request.ReadyStatusRequest;
import com.comment.webcut.module.signaling.dto.request.SignalMessage;
import com.comment.webcut.module.signaling.dto.request.ZIndexUpdateRequest;
import com.corundumstudio.socketio.SocketIOClient;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SignalingService {

	private final RoomSessionManager roomSessionManager;
	private final RoomService roomService;

	@Transactional
	public void joinRoom(JoinRoomRequest request, String sessionId, SocketIOClient client) {
		// DB에 참가자 저장
		roomService.addParticipant(
			request.getRoomCode(),
			UUID.fromString(request.getUserId()),
			request.getNickname());
		log.info("Participant saved to DB: roomCode={}, userId={}", request.getRoomCode(), request.getUserId());

		// 인메모리 세션 등록
		roomSessionManager.addSession(request.getRoomCode(), request.getUserId(), sessionId, client);

		// 클라이언트를 Socket.IO room에 추가
		client.joinRoom(request.getRoomCode());
	}

	public void forwardSignal(SignalMessage message, String eventType) {
		SocketIOClient targetClient = roomSessionManager.getClient(message.getRoomCode(), message.getTargetId());

		if (targetClient != null) {
			targetClient.sendEvent(eventType, message);
			log.info("{} forwarded: roomCode={}, sender={}, target={}",
				eventType.toUpperCase(), message.getRoomCode(), message.getSenderId(), message.getTargetId());
		} else {
			log.warn("{} failed - target not found: roomCode={}, target={}",
				eventType.toUpperCase(), message.getRoomCode(), message.getTargetId());
		}
	}

	public void updateReadyStatus(ReadyStatusRequest request) {
		roomSessionManager.updateReadyStatus(
			request.getRoomCode(),
			request.getUserId(),
			request.getReady());
		log.info("Ready status updated: roomCode={}, userId={}, ready={}",
			request.getRoomCode(), request.getUserId(), request.getReady());
	}

	public void updateCoordinates(MoveCoordinateRequest request) {
		roomSessionManager.updateCoordinates(
			request.getRoomCode(),
			request.getUserId(),
			request.getX(),
			request.getY());
	}

	public void removeSession(String sessionId) {
		roomSessionManager.removeSession(sessionId);
	}

	public void updateLayerOrder(ZIndexUpdateRequest request) {
		roomSessionManager.updateLayerOrder(request.getRoomCode(), request.getLayers());
	}

	public int getRoomParticipantCount(String roomCode) {
		return roomSessionManager.getRoomParticipantCount(roomCode);
	}

	public void forwardGenericEvent(GenericEventRequest request) {
		SocketIOClient targetClient = roomSessionManager.getClient(request.getRoomCode(), request.getTargetId());

		if (targetClient != null) {
			targetClient.sendEvent(request.getEventType(), request);
			log.info("Generic event forwarded: eventType={}, roomCode={}, sender={}, target={}",
				request.getEventType(), request.getRoomCode(), request.getSenderId(), request.getTargetId());
		} else {
			log.warn("Generic event failed - target not found: eventType={}, roomCode={}, target={}",
				request.getEventType(), request.getRoomCode(), request.getTargetId());
		}
	}
}
