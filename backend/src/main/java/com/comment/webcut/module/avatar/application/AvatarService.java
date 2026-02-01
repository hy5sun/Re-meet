package com.comment.webcut.module.avatar.application;

import static com.comment.webcut.common.exception.value.ErrorCode.AVATAR_ACCESS_FORBIDDEN;
import static com.comment.webcut.common.exception.value.ErrorCode.AVATAR_NOT_FOUND;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.avatar.dto.request.AvatarRequest;
import com.comment.webcut.module.avatar.dto.request.CreateAvatarRequest;
import com.comment.webcut.module.avatar.dto.response.AvatarDetailResponse;
import com.comment.webcut.module.avatar.dto.response.AvatarDto;
import com.comment.webcut.module.avatar.dto.response.AvatarListResponse;
import com.comment.webcut.module.avatar.dto.response.QuestionAndAnswerDto;
import com.comment.webcut.module.avatar.infrastructure.AvatarRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AvatarService {

	private final AvatarRepository avatarRepository;
	private final SurveyService surveyService;

	private static final String DEFAULT_ORIGINAL_IMAGE_URL = "https://example.com/avatar.png"; // S3 연결 후 삭제 예정
	private static final String DEFAULT_ORIGINAL_VOICE_URL = "https://example.com/voice.mp4"; // S3 연결 후 삭제 예정

	@Transactional
	public AvatarDto createAvatar(UUID memberId, MultipartFile image, MultipartFile voice,
		CreateAvatarRequest request) {

		Avatar avatar = saveAvatar(memberId, DEFAULT_ORIGINAL_IMAGE_URL, DEFAULT_ORIGINAL_VOICE_URL,
			request.avatarInfo());
		surveyService.saveSurveyAnswer(memberId, avatar.getId(), request.answers());

		return AvatarDto.from(avatar, DEFAULT_ORIGINAL_IMAGE_URL);
	}

	@Transactional(readOnly = true)
	public AvatarListResponse getAllAvatars(UUID memberId, int page, int size) {
		int safePage = Math.max(page, 1);
		int safeSize = Math.max(size, 1);

		Page<Avatar> avatarPage = avatarRepository.findAllByMemberId(memberId, PageRequest.of(safePage - 1, safeSize));

		List<AvatarDto> avatars = avatarPage.getContent().stream()
			.map(avatar -> AvatarDto.from(avatar, avatar.getImagePath()))
			.toList();

		return AvatarListResponse.of(avatars, safePage, safeSize, avatarPage.getTotalElements());
	}

	@Transactional(readOnly = true)
	public AvatarDetailResponse getAvatarById(UUID memberId, UUID avatarId) {
		Avatar avatar = getValidatedAvatar(memberId, avatarId);

		List<QuestionAndAnswerDto> questionAndAnswers = surveyService.getSurveyAnswer(memberId, avatarId);

		return AvatarDetailResponse.from(avatar, questionAndAnswers, avatar.getImagePath(), avatar.getVoicePath());
	}

	@Transactional
	public void deleteAvatarById(UUID memberId, UUID avatarId) {
		Avatar avatar = getValidatedAvatar(memberId, avatarId);

		surveyService.deleteSurveyAnswer(memberId, avatarId);

		avatarRepository.delete(avatar);
	}

	private Avatar saveAvatar(UUID memberId, String imagePath, String voicePath, AvatarRequest request) {
		Avatar avatar = Avatar.builder()
			.memberId(memberId)
			.imagePath(imagePath)
			.voicePath(voicePath)
			.name(request.name())
			.description(request.description())
			.avatarRole(request.avatarRole())
			.memberRole(request.memberRole())
			.build();

		return avatarRepository.save(avatar);
	}

	private Avatar getValidatedAvatar(UUID memberId, UUID avatarId) {
		Avatar avatar = avatarRepository
			.findById(avatarId)
			.orElseThrow(() -> new BusinessException(AVATAR_NOT_FOUND));

		if (!avatar.getMemberId().equals(memberId)) {
			throw new BusinessException(AVATAR_ACCESS_FORBIDDEN);
		}

		return avatar;
	}
}
