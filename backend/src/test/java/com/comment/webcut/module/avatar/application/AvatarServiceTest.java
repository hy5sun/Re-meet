package com.comment.webcut.module.avatar.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.mock.web.MockMultipartFile;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.avatar.dto.request.AvatarRequest;
import com.comment.webcut.module.avatar.dto.request.CreateAvatarRequest;
import com.comment.webcut.module.avatar.dto.response.AvatarDetailResponse;
import com.comment.webcut.module.avatar.dto.response.AvatarDto;
import com.comment.webcut.module.avatar.dto.response.AvatarListResponse;
import com.comment.webcut.module.avatar.dto.response.QuestionAndAnswerDto;
import com.comment.webcut.module.avatar.infrastructure.AvatarRepository;

@ExtendWith(MockitoExtension.class)
class AvatarServiceTest {

	@Mock
	private AvatarRepository avatarRepository;

	@Mock
	private SurveyService surveyService;

	@InjectMocks
	private AvatarService avatarService;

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
			.imagePath("https://example.com/image.png")
			.voicePath("https://example.com/voice.mp4")
			.name("테스트 아바타")
			.description("테스트 설명")
			.avatarRole("친구")
			.memberRole("사용자")
			.build();
	}

	@Nested
	class 아바타_생성 {

		@Test
		void 아바타를_정상적으로_생성한다() {
			// given
			MockMultipartFile image = new MockMultipartFile(
				"image", "test.jpg", "image/jpeg", new byte[] {1, 2, 3});
			MockMultipartFile voice = new MockMultipartFile(
				"voice", "test.mp3", "audio/mpeg", new byte[] {1, 2, 3});
			AvatarRequest avatarRequest = new AvatarRequest(
				"테스트 아바타", "테스트 설명", "친구", "사용자", false);
			CreateAvatarRequest request = new CreateAvatarRequest(avatarRequest, List.of());

			given(avatarRepository.save(any(Avatar.class))).willReturn(avatar);

			// when
			AvatarDto result = avatarService.createAvatar(memberId, image, voice, request);

			// then
			assertThat(result).isNotNull();
			assertThat(result.name()).isEqualTo("테스트 아바타");
			verify(avatarRepository).save(any(Avatar.class));
			verify(surveyService).saveSurveyAnswer(any(UUID.class), any(UUID.class), anyList());
		}
	}

	@Nested
	class 아바타_목록_조회 {

		@Test
		void 아바타_목록을_페이징하여_조회한다() {
			// given
			Page<Avatar> avatarPage = new PageImpl<>(List.of(avatar), PageRequest.of(0, 5), 1);
			given(avatarRepository.findAllByMemberId(eq(memberId), any(PageRequest.class)))
				.willReturn(avatarPage);

			// when
			AvatarListResponse result = avatarService.getAllAvatars(memberId, 1, 5);

			// then
			assertThat(result.avatars()).hasSize(1);
			assertThat(result.page()).isEqualTo(1);
			assertThat(result.total()).isEqualTo(1);
		}

		@Test
		void 페이지_번호가_0_이하이면_1로_보정한다() {
			// given
			Page<Avatar> avatarPage = new PageImpl<>(List.of(), PageRequest.of(0, 5), 0);
			given(avatarRepository.findAllByMemberId(eq(memberId), any(PageRequest.class)))
				.willReturn(avatarPage);

			// when
			AvatarListResponse result = avatarService.getAllAvatars(memberId, 0, 5);

			// then
			assertThat(result.page()).isEqualTo(1);
		}
	}

	@Nested
	class 아바타_상세_조회 {

		@Test
		void 아바타_상세를_정상적으로_조회한다() {
			// given
			given(avatarRepository.findById(avatarId)).willReturn(Optional.of(avatar));
			given(surveyService.getSurveyAnswer(memberId, avatarId))
				.willReturn(List.of(new QuestionAndAnswerDto(1, "질문1", "답변1")));

			// when
			AvatarDetailResponse result = avatarService.getAvatarById(memberId, avatarId);

			// then
			assertThat(result.name()).isEqualTo("테스트 아바타");
			assertThat(result.answers()).hasSize(1);
		}

		@Test
		void 존재하지_않는_아바타_조회_시_예외가_발생한다() {
			// given
			given(avatarRepository.findById(avatarId)).willReturn(Optional.empty());

			// when & then
			assertThatThrownBy(() -> avatarService.getAvatarById(memberId, avatarId))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.AVATAR_NOT_FOUND);
		}

		@Test
		void 다른_회원의_아바타_조회_시_예외가_발생한다() {
			// given
			UUID otherMemberId = UUID.randomUUID();
			given(avatarRepository.findById(avatarId)).willReturn(Optional.of(avatar));

			// when & then
			assertThatThrownBy(() -> avatarService.getAvatarById(otherMemberId, avatarId))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.AVATAR_ACCESS_FORBIDDEN);
		}
	}

	@Nested
	class 아바타_삭제 {

		@Test
		void 아바타를_정상적으로_삭제한다() {
			// given
			given(avatarRepository.findById(avatarId)).willReturn(Optional.of(avatar));

			// when
			avatarService.deleteAvatarById(memberId, avatarId);

			// then
			verify(surveyService).deleteSurveyAnswer(memberId, avatarId);
			verify(avatarRepository).delete(avatar);
		}

		@Test
		void 존재하지_않는_아바타_삭제_시_예외가_발생한다() {
			// given
			given(avatarRepository.findById(avatarId)).willReturn(Optional.empty());

			// when & then
			assertThatThrownBy(() -> avatarService.deleteAvatarById(memberId, avatarId))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.AVATAR_NOT_FOUND);
		}

		@Test
		void 다른_회원의_아바타_삭제_시_예외가_발생한다() {
			// given
			UUID otherMemberId = UUID.randomUUID();
			given(avatarRepository.findById(avatarId)).willReturn(Optional.of(avatar));

			// when & then
			assertThatThrownBy(() -> avatarService.deleteAvatarById(otherMemberId, avatarId))
				.isInstanceOf(BusinessException.class)
				.extracting(e -> ((BusinessException)e).getErrorCode())
				.isEqualTo(ErrorCode.AVATAR_ACCESS_FORBIDDEN);
		}
	}
}
