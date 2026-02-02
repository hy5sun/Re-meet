package com.comment.webcut.module.signaling.handler;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import com.comment.webcut.module.signaling.application.SignalingService;
import com.comment.webcut.module.signaling.domain.DisconnectInfo;
import com.comment.webcut.module.signaling.domain.JoinResult;
import com.comment.webcut.module.signaling.dto.request.GenericEventRequest;
import com.comment.webcut.module.signaling.dto.request.JoinRoomRequest;
import com.comment.webcut.module.signaling.dto.request.SignalMessage;
import com.comment.webcut.module.signaling.dto.response.UserJoinedEvent;
import com.corundumstudio.socketio.AckRequest;
import com.corundumstudio.socketio.BroadcastOperations;
import com.corundumstudio.socketio.SocketIOClient;
import com.corundumstudio.socketio.SocketIOServer;
import com.corundumstudio.socketio.namespace.Namespace;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class SignalingEventHandlerTest {

	@Mock
	private SocketIOServer socketIOServer;

	@Mock
	private SignalingService signalingService;

	@Mock
	private SocketIOClient client;

	@Mock
	private AckRequest ackRequest;

	@Mock
	private Namespace namespace;

	@Mock
	private BroadcastOperations broadcastOperations;

	@InjectMocks
	private SignalingEventHandler handler;

	private static final String ROOM_CODE = "123456";
	private static final String USER_ID = UUID.randomUUID().toString();
	private static final String SESSION_ID = UUID.randomUUID().toString();

	@BeforeEach
	void setUp() {
		when(client.getSessionId()).thenReturn(java.util.UUID.fromString(SESSION_ID));
	}

	@Nested
	class Join_이벤트 {

		@Test
		void 참가자가_방에_입장하면_서비스를_통해_처리된다() {
			// given
			JoinRoomRequest request = new JoinRoomRequest(ROOM_CODE, USER_ID, "테스트유저");
			JoinResult result = new JoinResult(JoinResult.Status.SUCCESS, "입장 성공", List.of());

			when(signalingService.joinRoom(eq(request), eq(SESSION_ID), eq(client))).thenReturn(result);
			when(socketIOServer.getNamespace("/ws-signaling")).thenReturn(namespace);
			when(namespace.getRoomOperations(ROOM_CODE)).thenReturn(broadcastOperations);

			// when
			handler.onJoin(client, request, ackRequest);

			// then
			verify(signalingService).joinRoom(eq(request), eq(SESSION_ID), eq(client));
		}

		@Test
		void 입장_시_같은_방의_다른_참가자들에게_알림을_보낸다() {
			// given
			JoinRoomRequest request = new JoinRoomRequest(ROOM_CODE, USER_ID, "테스트유저");
			JoinResult result = new JoinResult(JoinResult.Status.SUCCESS, "입장 성공", List.of());

			when(signalingService.joinRoom(eq(request), eq(SESSION_ID), eq(client))).thenReturn(result);
			when(socketIOServer.getNamespace("/ws-signaling")).thenReturn(namespace);
			when(namespace.getRoomOperations(ROOM_CODE)).thenReturn(broadcastOperations);

			// when
			handler.onJoin(client, request, ackRequest);

			// then
			verify(broadcastOperations).sendEvent(eq("user-joined"), eq(client), any(UserJoinedEvent.class));
		}

		@Test
		void ACK_요청이_있으면_ACK를_보낸다() {
			// given
			JoinRoomRequest request = new JoinRoomRequest(ROOM_CODE, USER_ID, "테스트유저");
			JoinResult result = new JoinResult(JoinResult.Status.SUCCESS, "입장 성공", List.of());

			when(signalingService.joinRoom(eq(request), eq(SESSION_ID), eq(client))).thenReturn(result);
			when(socketIOServer.getNamespace("/ws-signaling")).thenReturn(namespace);
			when(namespace.getRoomOperations(ROOM_CODE)).thenReturn(broadcastOperations);
			when(ackRequest.isAckRequested()).thenReturn(true);

			// when
			handler.onJoin(client, request, ackRequest);

			// then
			verify(ackRequest).sendAckData(any(Object.class));
		}
	}

	@Nested
	class Offer_이벤트 {

		@Test
		void Offer를_서비스를_통해_대상에게_전달한다() {
			// given
			String targetId = UUID.randomUUID().toString();
			SignalMessage message = new SignalMessage(ROOM_CODE, USER_ID, targetId, "sdp-offer-data");

			// when
			handler.onOffer(client, message, ackRequest);

			// then
			verify(signalingService).forwardSignal(message, "offer");
		}
	}

	@Nested
	class Answer_이벤트 {

		@Test
		void Answer를_서비스를_통해_대상에게_전달한다() {
			// given
			String targetId = UUID.randomUUID().toString();
			SignalMessage message = new SignalMessage(ROOM_CODE, USER_ID, targetId, "sdp-answer-data");

			// when
			handler.onAnswer(client, message, ackRequest);

			// then
			verify(signalingService).forwardSignal(message, "answer");
		}
	}

	@Nested
	class ICE_Candidate_이벤트 {

		@Test
		void ICE_Candidate를_서비스를_통해_대상에게_전달한다() {
			// given
			String targetId = UUID.randomUUID().toString();
			SignalMessage message = new SignalMessage(ROOM_CODE, USER_ID, targetId, "ice-candidate-data");

			// when
			handler.onIceCandidate(client, message, ackRequest);

			// then
			verify(signalingService).forwardSignal(message, "ice-candidate");
		}
	}

	@Nested
	class SendTo_이벤트 {

		@Test
		void 범용_이벤트를_서비스를_통해_대상에게_전달한다() {
			// given
			String targetId = UUID.randomUUID().toString();
			GenericEventRequest request = new GenericEventRequest(
				ROOM_CODE, USER_ID, targetId, "custom-event", "test-payload");

			// when
			handler.onSendTo(client, request, ackRequest);

			// then
			verify(signalingService).forwardGenericEvent(request);
		}
	}

	@Nested
	class SendAll_이벤트 {

		@Test
		void 범용_이벤트를_같은_방_전체에게_브로드캐스트한다() {
			// given
			GenericEventRequest request = new GenericEventRequest(
				ROOM_CODE, USER_ID, null, "custom-event", "test-payload");

			when(socketIOServer.getNamespace("/ws-signaling")).thenReturn(namespace);
			when(namespace.getRoomOperations(ROOM_CODE)).thenReturn(broadcastOperations);

			// when
			handler.onSendAll(client, request, ackRequest);

			// then
			verify(broadcastOperations).sendEvent("custom-event", request);
		}
	}

	@Nested
	class SendOthers_이벤트 {

		@Test
		void 범용_이벤트를_본인_제외_같은_방에_브로드캐스트한다() {
			// given
			GenericEventRequest request = new GenericEventRequest(
				ROOM_CODE, USER_ID, null, "custom-event", "test-payload");

			when(socketIOServer.getNamespace("/ws-signaling")).thenReturn(namespace);
			when(namespace.getRoomOperations(ROOM_CODE)).thenReturn(broadcastOperations);

			// when
			handler.onSendOthers(client, request, ackRequest);

			// then
			verify(broadcastOperations).sendEvent("custom-event", client, request);
		}
	}

	@Nested
	class Disconnect_이벤트 {

		@Test
		void 연결_해제_시_세션이_제거된다() {
			// given
			when(signalingService.handleDisconnect(SESSION_ID)).thenReturn(null);

			// when
			handler.onDisconnect(client);

			// then
			verify(signalingService).handleDisconnect(SESSION_ID);
		}

		@Test
		void 연결_해제_시_같은_방_참가자에게_알림을_보낸다() {
			// given
			DisconnectInfo info = new DisconnectInfo(ROOM_CODE, USER_ID, "테스트유저");
			when(signalingService.handleDisconnect(SESSION_ID)).thenReturn(info);
			when(socketIOServer.getNamespace("/ws-signaling")).thenReturn(namespace);
			when(namespace.getRoomOperations(ROOM_CODE)).thenReturn(broadcastOperations);

			// when
			handler.onDisconnect(client);

			// then
			verify(broadcastOperations).sendEvent(eq("user-disconnected"), any());
		}
	}
}
