package com.comment.webcut.module.avatar.application;

import static com.comment.webcut.common.exception.value.ErrorCode.AVATAR_ACCESS_FORBIDDEN;
import static com.comment.webcut.common.exception.value.ErrorCode.AVATAR_NOT_FOUND;
import static com.comment.webcut.common.exception.value.ErrorCode.FILE_EMPTY;

import java.util.List;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.storage.application.FileStorageService;
import com.comment.webcut.common.storage.application.FileValidationService;
import com.comment.webcut.common.storage.application.ThumbnailService;
import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.avatar.dto.request.AvatarRequest;
import com.comment.webcut.module.avatar.dto.request.CreateAvatarRequest;
import com.comment.webcut.module.avatar.dto.response.AvatarDetailResponse;
import com.comment.webcut.module.avatar.dto.response.AvatarDto;
import com.comment.webcut.module.avatar.dto.response.AvatarListResponse;
import com.comment.webcut.module.avatar.dto.response.QuestionAndAnswerDto;
import com.comment.webcut.module.avatar.event.AvatarCreatedEvent;
import com.comment.webcut.module.avatar.infrastructure.AvatarRepository;
import com.comment.webcut.module.chat.infrastructure.ChatMessageRepository;
import com.comment.webcut.module.chat.infrastructure.ChatSessionRepository;
import com.comment.webcut.module.video.infrastructure.VideoRepository;
import com.comment.webcut.module.voice.infrastructure.VoiceRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class AvatarService {

	private static final String AVATAR_IMAGE_DIR = "avatars/images";
	private static final String AVATAR_IMAGE_THUMB_DIR = "avatars/images-thumb";
	private static final String AVATAR_VOICE_DIR = "avatars/voices";
	private static final int AVATAR_THUMB_MAX_WIDTH = 200;
	private static final float THUMB_JPEG_QUALITY = 0.8f;

	private final AvatarRepository avatarRepository;
	private final SurveyService surveyService;
	private final FileStorageService fileStorageService;
	private final FileValidationService fileValidationService;
	private final ThumbnailService thumbnailService;
	private final ApplicationEventPublisher eventPublisher;
	private final ChatMessageRepository chatMessageRepository;
	private final ChatSessionRepository chatSessionRepository;
	private final VideoRepository videoRepository;
	private final VoiceRepository voiceRepository;

	@Transactional
	public AvatarDto createAvatar(UUID memberId, MultipartFile image, MultipartFile voice,
		CreateAvatarRequest request) {

		if (image == null || image.isEmpty()) {
			throw new BusinessException(FILE_EMPTY);
		}
		fileValidationService.validate(image);

		if (voice != null && !voice.isEmpty()) {
			fileValidationService.validate(voice);
		}

		Avatar avatar = saveAvatar(memberId, image, voice, request.avatarInfo());
		surveyService.saveSurveyAnswer(memberId, avatar.getId(), request.answers());

		// 음성 파일이 있으면 트랜잭션 커밋 후 비동기로 음성 클로닝 실행
		if (voice != null && !voice.isEmpty()) {
			eventPublisher.publishEvent(new AvatarCreatedEvent(avatar.getId()));
		}

		return AvatarDto.from(avatar,
			fileStorageService.getFullUrl(avatar.getImagePath()),
			fileStorageService.getFullUrl(avatar.getThumbnailPath()));
	}

	@Transactional(readOnly = true)
	public AvatarListResponse getAllAvatars(UUID memberId, int page, int size) {
		int safePage = Math.max(page, 1);
		int safeSize = Math.max(size, 1);

		Page<Avatar> avatarPage = avatarRepository.findAllByMemberIdOrderByCreatedAtAsc(memberId,
			PageRequest.of(safePage - 1, safeSize));

		List<AvatarDto> avatars = avatarPage.getContent().stream()
			.map(avatar -> AvatarDto.from(avatar,
				fileStorageService.getFullUrl(avatar.getImagePath()),
				fileStorageService.getFullUrl(avatar.getThumbnailPath())))
			.toList();

		return AvatarListResponse.of(avatars, safePage, safeSize, avatarPage.getTotalElements());
	}

	@Transactional(readOnly = true)
	public AvatarDetailResponse getAvatarById(UUID memberId, UUID avatarId) {
		Avatar avatar = getValidatedAvatar(memberId, avatarId);

		List<QuestionAndAnswerDto> questionAndAnswers = surveyService.getSurveyAnswer(memberId, avatarId);

		return AvatarDetailResponse.from(avatar, questionAndAnswers,
			fileStorageService.getFullUrl(avatar.getImagePath()),
			fileStorageService.getFullUrl(avatar.getThumbnailPath()),
			fileStorageService.getFullUrl(avatar.getVoicePath()));
	}

	@Transactional
	public void deleteAvatarById(UUID memberId, UUID avatarId) {
		Avatar avatar = getValidatedAvatar(memberId, avatarId);

		chatMessageRepository.deleteAllByAvatarId(avatarId);
		chatSessionRepository.deleteAllByAvatarId(avatarId);
		videoRepository.deleteAllByAvatarId(avatarId);
		voiceRepository.deleteAllByAvatarId(avatarId);
		surveyService.deleteSurveyAnswer(memberId, avatarId);

		deleteAvatarFiles(avatar);

		avatarRepository.delete(avatar);
	}

	private void deleteAvatarFiles(Avatar avatar) {
		String imagePath = avatar.getImagePath();
		if (imagePath != null && !imagePath.isBlank()) {
			fileStorageService.delete(imagePath);
		}

		String thumbnailPath = avatar.getThumbnailPath();
		if (thumbnailPath != null && !thumbnailPath.isBlank()) {
			fileStorageService.delete(thumbnailPath);
		}

		String voicePath = avatar.getVoicePath();
		if (voicePath != null && !voicePath.isBlank()) {
			fileStorageService.delete(voicePath);
		}
	}

	private Avatar saveAvatar(UUID memberId, MultipartFile image, MultipartFile voice, AvatarRequest request) {
		String imagePath = fileStorageService.store(image, AVATAR_IMAGE_DIR);

		String thumbnailPath = null;
		try {
			byte[] thumbBytes = thumbnailService.generateThumbnail(image, AVATAR_THUMB_MAX_WIDTH, THUMB_JPEG_QUALITY);
			if (thumbBytes != null) {
				String thumbFilename = UUID.randomUUID() + ".jpg";
				thumbnailPath = fileStorageService.store(thumbBytes, AVATAR_IMAGE_THUMB_DIR, thumbFilename,
					"image/jpeg");
			}
		} catch (Exception e) {
			log.warn("Avatar thumbnail generation failed: memberId={}", memberId, e);
		}

		String voicePath = null;
		if (voice != null && !voice.isEmpty()) {
			voicePath = fileStorageService.store(voice, AVATAR_VOICE_DIR);
		}

		Avatar avatar = Avatar.builder()
			.memberId(memberId)
			.imagePath(imagePath)
			.thumbnailPath(thumbnailPath)
			.voicePath(voicePath)
			.name(request.name())
			.description(request.description())
			.avatarRole(request.avatarRole())
			.memberRole(request.memberRole())
			.dead(request.dead())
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
