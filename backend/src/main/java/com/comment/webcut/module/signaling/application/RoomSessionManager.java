package com.comment.webcut.module.signaling.application;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

import com.comment.webcut.module.signaling.domain.DisconnectInfo;
import com.comment.webcut.module.signaling.domain.SessionInfo;
import com.comment.webcut.module.signaling.dto.LayerInfo;
import com.corundumstudio.socketio.SocketIOClient;

import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
public class RoomSessionManager {

	// roomCode -> userId -> SessionInfo
	private final Map<String, Map<String, SessionInfo>> roomSessions = new ConcurrentHashMap<>();

	// sessionId -> roomCode 매핑 (disconnect 시 빠른 조회용)
	private final Map<String, String> sessionToRoom = new ConcurrentHashMap<>();

	// roomCode -> 레이어 순서
	private final Map<String, List<LayerInfo>> roomLayerOrders = new ConcurrentHashMap<>();

	public void addSession(String roomCode, String userId, String nickname, String sessionId, SocketIOClient client) {
		roomSessions.putIfAbsent(roomCode, new ConcurrentHashMap<>());
		Map<String, SessionInfo> sessions = roomSessions.get(roomCode);

		SessionInfo sessionInfo = new SessionInfo(userId, sessionId, nickname, client);
		sessions.put(userId, sessionInfo);
		sessionToRoom.put(sessionId, roomCode);

		log.info("Session added: roomCode={}, userId={}, sessionId={}", roomCode, userId, sessionId);
	}

	public DisconnectInfo removeSession(String sessionId) {
		String roomCode = sessionToRoom.remove(sessionId);
		if (roomCode == null) {
			return null;
		}

		Map<String, SessionInfo> sessions = roomSessions.get(roomCode);
		if (sessions != null) {
			SessionInfo removed = null;
			for (Map.Entry<String, SessionInfo> entry : sessions.entrySet()) {
				if (entry.getValue().getSessionId().equals(sessionId)) {
					removed = entry.getValue();
					sessions.remove(entry.getKey());
					break;
				}
			}

			if (sessions.isEmpty()) {
				roomSessions.remove(roomCode);
				roomLayerOrders.remove(roomCode);
				log.info("Room removed (no participants): roomCode={}", roomCode);
			}

			if (removed != null) {
				log.info("Session removed: roomCode={}, userId={}, sessionId={}", roomCode, removed.getUserId(),
					sessionId);
				return new DisconnectInfo(roomCode, removed.getUserId(), removed.getNickname());
			}
		}
		return null;
	}

	public SessionInfo getExistingSession(String roomCode, String userId) {
		Map<String, SessionInfo> sessions = roomSessions.get(roomCode);
		if (sessions == null) {
			return null;
		}
		return sessions.get(userId);
	}

	public void removeSessionToRoomMapping(String sessionId) {
		sessionToRoom.remove(sessionId);
	}

	public SessionInfo removeUserSession(String roomCode, String userId) {
		Map<String, SessionInfo> sessions = roomSessions.get(roomCode);
		if (sessions == null) {
			return null;
		}

		SessionInfo removed = sessions.remove(userId);
		if (removed != null) {
			sessionToRoom.remove(removed.getSessionId());
			log.info("User session removed (kick): roomCode={}, userId={}, sessionId={}",
				roomCode, userId, removed.getSessionId());

			if (sessions.isEmpty()) {
				roomSessions.remove(roomCode);
				roomLayerOrders.remove(roomCode);
				log.info("Room removed (no participants): roomCode={}", roomCode);
			}
		}
		return removed;
	}

	public SocketIOClient getClient(String roomCode, String userId) {
		Map<String, SessionInfo> sessions = roomSessions.get(roomCode);
		if (sessions == null) {
			return null;
		}

		SessionInfo sessionInfo = sessions.get(userId);
		return sessionInfo != null ? sessionInfo.getClient() : null;
	}

	public void updateReadyStatus(String roomCode, String userId, Boolean ready) {
		Map<String, SessionInfo> sessions = roomSessions.get(roomCode);
		if (sessions != null) {
			SessionInfo sessionInfo = sessions.get(userId);
			if (sessionInfo != null) {
				sessionInfo.setReady(ready);
				log.info("Ready status updated: roomCode={}, userId={}, ready={}", roomCode, userId, ready);
			}
		}
	}

	public void updateCoordinates(String roomCode, String userId, Double x, Double y) {
		Map<String, SessionInfo> sessions = roomSessions.get(roomCode);
		if (sessions != null) {
			SessionInfo sessionInfo = sessions.get(userId);
			if (sessionInfo != null) {
				sessionInfo.setX(x);
				sessionInfo.setY(y);
			}
		}
	}

	public int getRoomParticipantCount(String roomCode) {
		Map<String, SessionInfo> sessions = roomSessions.get(roomCode);
		return sessions != null ? sessions.size() : 0;
	}

	public void updateLayerOrder(String roomCode, List<LayerInfo> layers) {
		roomLayerOrders.put(roomCode, layers);
		log.info("Layer order updated: roomCode={}, layerCount={}", roomCode, layers.size());
	}
}
