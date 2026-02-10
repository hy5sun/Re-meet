package com.comment.webcut.module.room.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.config.TestSocketIOConfig;
import com.comment.webcut.module.room.domain.RoomParticipant;
import com.comment.webcut.module.room.domain.value.RoomStatus;
import com.comment.webcut.module.room.dto.request.CreateRoomRequest;
import com.comment.webcut.module.room.dto.response.RoomResponse;
import com.comment.webcut.module.video.application.VideoService;
import com.comment.webcut.module.video.domain.value.VideoStatus;
import com.comment.webcut.module.video.dto.response.VideoGenerateResponse;

@SpringBootTest(properties = "spring.profiles.active=test")
@ActiveProfiles("test")
// @Import({TestSocketIOConfig.class, TestRedisConfig.class})
@Import(TestSocketIOConfig.class)
@Transactional
class RoomServiceTest {

	@Autowired
	private RoomService roomService;

	@MockBean
	private RedisTemplate<String, Object> redisTemplate;

	@MockBean
	private VideoService videoService;

	private UUID hostId;
	private CreateRoomRequest createRoomRequest;

	@BeforeEach
	void setUp() {
		hostId = UUID.randomUUID();
		createRoomRequest = new CreateRoomRequest(null, null, null, 4);

		// VideoService mock 설정
		given(videoService.generateVideo(any(), any()))
			.willReturn(new VideoGenerateResponse(UUID.randomUUID(), VideoStatus.PROCESSING));
	}

	@Nested
	class 방_생성 {

		@Test
		void 방_생성_시_6자리_코드가_생성된다() {
			// when
			RoomResponse response = roomService.createRoom(hostId, createRoomRequest);

			// then
			assertThat(response.roomCode()).hasSize(6);
			assertThat(response.roomCode()).matches("\\d{6}");
		}

		@Test
		void 방_생성_시_호스트가_참가자로_등록된다() {
			// when
			RoomResponse response = roomService.createRoom(hostId, createRoomRequest);

			// then
			assertThat(response.participants()).hasSize(1);
			assertThat(response.participants().get(0).id()).isEqualTo(hostId);
			assertThat(response.participants().get(0).isHost()).isTrue();
		}

		@Test
		void 방_생성_시_상태는_WAITING이다() {
			// when
			RoomResponse response = roomService.createRoom(hostId, createRoomRequest);

			// then
			assertThat(response.roomStatus()).isEqualTo(RoomStatus.WAITING);
		}

		@Test
		void 방_생성_시_totalCuts가_설정된다() {
			// given
			CreateRoomRequest request = new CreateRoomRequest(null, null, null, 8);

			// when
			RoomResponse response = roomService.createRoom(hostId, request);

			// then
			assertThat(response.totalCuts()).isEqualTo(8);
		}
	}

	@Nested
	class 방_조회 {

		@Test
		void roomCode로_방을_조회할_수_있다() {
			// given
			RoomResponse created = roomService.createRoom(hostId, createRoomRequest);

			// when
			RoomResponse found = roomService.getRoomByCode(created.roomCode());

			// then
			assertThat(found.id()).isEqualTo(created.id());
			assertThat(found.roomCode()).isEqualTo(created.roomCode());
		}

		@Test
		void 존재하지_않는_roomCode로_조회_시_예외가_발생한다() {
			// when & then
			assertThatThrownBy(() -> roomService.getRoomByCode("999999"))
				.isInstanceOf(BusinessException.class);
		}
	}

	@Nested
	class 참가자_추가 {

		@Test
		void 참가자를_방에_추가할_수_있다() {
			// given
			RoomResponse room = roomService.createRoom(hostId, createRoomRequest);
			UUID participantId = UUID.randomUUID();

			// when
			RoomParticipant participant = roomService.addParticipant(room.roomCode(), participantId, "테스트유저");

			// then
			assertThat(participant.getMemberId()).isEqualTo(participantId);
			assertThat(participant.getNickname()).isEqualTo("테스트유저");
			assertThat(participant.getConnected()).isTrue();
		}

		@Test
		void 같은_참가자가_다시_참가해도_중복_생성되지_않는다() {
			// given
			RoomResponse room = roomService.createRoom(hostId, createRoomRequest);
			UUID participantId = UUID.randomUUID();
			roomService.addParticipant(room.roomCode(), participantId, "테스트유저");

			// when
			RoomParticipant participant = roomService.addParticipant(room.roomCode(), participantId, "다른닉네임");

			// then
			RoomResponse updated = roomService.getRoomByCode(room.roomCode());
			long count = updated.participants().stream().filter(p -> p.id().equals(participantId)).count();
			assertThat(count).isEqualTo(1);
		}

		@Test
		void 존재하지_않는_방에_참가_시_예외가_발생한다() {
			// given
			UUID participantId = UUID.randomUUID();

			// when & then
			assertThatThrownBy(() -> roomService.addParticipant("999999", participantId, "테스트유저"))
				.isInstanceOf(BusinessException.class);
		}

		@Test
		void 여러_참가자가_방에_참가할_수_있다() {
			// given
			RoomResponse room = roomService.createRoom(hostId, createRoomRequest);
			UUID participant1 = UUID.randomUUID();
			UUID participant2 = UUID.randomUUID();
			UUID participant3 = UUID.randomUUID();

			// when
			roomService.addParticipant(room.roomCode(), participant1, "참가자1");
			roomService.addParticipant(room.roomCode(), participant2, "참가자2");
			roomService.addParticipant(room.roomCode(), participant3, "참가자3");

			// then
			RoomResponse updated = roomService.getRoomByCode(room.roomCode());
			assertThat(updated.participants()).hasSize(4); // 호스트 + 3명
		}
	}
}
