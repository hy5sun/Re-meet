package com.comment.webcut.module.video.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.reactive.function.client.WebClient;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.comment.webcut.common.storage.application.FileStorageService;
import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.avatar.infrastructure.AvatarRepository;
import com.comment.webcut.module.avatar.infrastructure.SurveyRepository;
import com.comment.webcut.module.room.infrastructure.RoomRepository;
import com.comment.webcut.module.signaling.application.RoomSessionManager;
import com.comment.webcut.module.video.domain.Video;
import com.comment.webcut.module.video.domain.value.VideoStatus;
import com.comment.webcut.module.video.dto.response.VideoListResponse;
import com.comment.webcut.module.video.infrastructure.VideoRepository;

@ExtendWith(MockitoExtension.class)
public class VideoServiceTest {

	@Mock
	private VideoRepository videoRepository;

	@Mock
	private AvatarRepository avatarRepository;

	@Mock
	private SurveyRepository surveyRepository;

	@Mock
	private RoomRepository roomRepository;

	@Mock
	private RoomSessionManager roomSessionManager;

	@Mock
	private VideoPromptBuilder promptBuilder;

	@Mock
	private FileStorageService fileStorageService;

	@Mock
	private WebClient fastApiWebClient;

	@InjectMocks
	private VideoService videoService;

	private UUID memberId;
	private UUID avatarId;
	private Avatar avatar;

	@BeforeEach
	void setUp() {
		memberId = UUID.randomUUID();
		avatarId = UUID.randomUUID();
		avatar = Avatar.builder()
			.id(avatarId)
			.memberId(memberId)
			.imagePath("avatars/images/test.jpg")
			.voicePath("avatars/voices/test.mp3")
			.name("테스트 아바타")
			.description("테스트 설명")
			.avatarRole("친구")
			.memberRole("사용자")
			.build();
	}

	@Nested
	class 아바타별_영상_목록_조회 {

		@Test
		void FAILED_상태를_제외하고_목록을_조회한다() {
			// given
			given(avatarRepository.findById(avatarId)).willReturn(Optional.of(avatar));

			UUID videoId1 = UUID.randomUUID();
			UUID videoId2 = UUID.randomUUID();
			Video video1 = Video.builder()
				.id(videoId1)
				.avatarId(avatarId)
				.status(VideoStatus.COMPLETED)
				.prompt("prompt-1")
				.idlePosePath("videos/idle-1.mp4")
				.actionPosePath("videos/action-1.mp4")
				.build();
			Video video2 = Video.builder()
				.id(videoId2)
				.avatarId(avatarId)
				.status(VideoStatus.PROCESSING)
				.prompt("prompt-2")
				.idlePosePath("videos/idle-2.mp4")
				.actionPosePath("videos/action-2.mp4")
				.build();

			given(fileStorageService.getFullUrl("videos/idle-1.mp4"))
				.willReturn("https://example.com/videos/idle-1.mp4");
			given(fileStorageService.getFullUrl("videos/action-1.mp4"))
				.willReturn("https://example.com/videos/action-1.mp4");
			given(fileStorageService.getFullUrl("videos/idle-2.mp4"))
				.willReturn("https://example.com/videos/idle-2.mp4");
			given(fileStorageService.getFullUrl("videos/action-2.mp4"))
				.willReturn("https://example.com/videos/action-2.mp4");

			given(videoRepository.findAllByAvatarIdExcludingFailed(eq(avatarId), any(PageRequest.class)))
				.willAnswer(invocation -> {
					PageRequest pageRequest = invocation.getArgument(1);
					return new PageImpl<>(List.of(video1, video2), pageRequest, 2);
				});

			// when
			VideoListResponse result = videoService.getAllAvatarVideosByAvatarId(memberId, avatarId, 1, 10);

			// then
			ArgumentCaptor<PageRequest> pageRequestCaptor = ArgumentCaptor.forClass(PageRequest.class);
			verify(videoRepository).findAllByAvatarIdExcludingFailed(eq(avatarId), pageRequestCaptor.capture());
			verify(videoRepository, never()).findAllByAvatarId(eq(avatarId), any(PageRequest.class));

			assertThat(pageRequestCaptor.getValue().getPageNumber()).isEqualTo(0);
			assertThat(pageRequestCaptor.getValue().getPageSize()).isEqualTo(10);

			assertThat(result.videos()).hasSize(2);
			assertThat(result.videos().get(0).videoId()).isEqualTo(videoId1);
			assertThat(result.videos().get(0).status()).isEqualTo(VideoStatus.COMPLETED);
			assertThat(result.videos().get(0).idlePoseUrl()).isEqualTo("https://example.com/videos/idle-1.mp4");
			assertThat(result.videos().get(0).actionPoseUrl()).isEqualTo("https://example.com/videos/action-1.mp4");

			assertThat(result.videos().get(1).videoId()).isEqualTo(videoId2);
			assertThat(result.videos().get(1).status()).isEqualTo(VideoStatus.PROCESSING);
			assertThat(result.videos().get(1).idlePoseUrl()).isEqualTo("https://example.com/videos/idle-2.mp4");
			assertThat(result.videos().get(1).actionPoseUrl()).isEqualTo("https://example.com/videos/action-2.mp4");

			assertThat(result.page()).isEqualTo(1);
			assertThat(result.size()).isEqualTo(10);
			assertThat(result.totalElements()).isEqualTo(2);
		}

		@Test
		void 페이지와_사이즈_값이_0_이하이면_기본값으로_보정한다() {
			// given
			given(avatarRepository.findById(avatarId)).willReturn(Optional.of(avatar));
			given(videoRepository.findAllByAvatarIdExcludingFailed(eq(avatarId), any(PageRequest.class)))
				.willReturn(new PageImpl<>(List.of(), PageRequest.of(0, 1), 0));

			// when
			videoService.getAllAvatarVideosByAvatarId(memberId, avatarId, 0, 0);

			// then
			ArgumentCaptor<PageRequest> pageRequestCaptor = ArgumentCaptor.forClass(PageRequest.class);
			verify(videoRepository).findAllByAvatarIdExcludingFailed(eq(avatarId), pageRequestCaptor.capture());
			assertThat(pageRequestCaptor.getValue().getPageNumber()).isEqualTo(0);
			assertThat(pageRequestCaptor.getValue().getPageSize()).isEqualTo(1);
		}

		@Test
		void 다른_회원의_아바타_영상_목록_조회_시_예외가_발생한다() {
			// given
			UUID otherMemberId = UUID.randomUUID();
			Avatar otherMembersAvatar = Avatar.builder()
				.id(avatarId)
				.memberId(otherMemberId)
				.imagePath("avatars/images/test.jpg")
				.voicePath("avatars/voices/test.mp3")
				.name("타인 아바타")
				.description("설명")
				.avatarRole("친구")
				.memberRole("사용자")
				.build();
			given(avatarRepository.findById(avatarId)).willReturn(Optional.of(otherMembersAvatar));

			// when & then
			assertThatThrownBy(() -> videoService.getAllAvatarVideosByAvatarId(memberId, avatarId, 1, 10))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.AVATAR_ACCESS_FORBIDDEN);
		}
	}
}
