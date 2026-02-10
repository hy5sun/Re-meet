package com.comment.webcut.module.avatar.application;

import static com.comment.webcut.common.exception.value.ErrorCode.AVATAR_ACCESS_FORBIDDEN;
import static com.comment.webcut.common.exception.value.ErrorCode.AVATAR_NOT_FOUND;
import static com.comment.webcut.common.exception.value.ErrorCode.FILE_EMPTY;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import net.coobird.thumbnailator.Thumbnails;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.storage.application.FileStorageService;
import com.comment.webcut.common.storage.application.FileValidationService;
import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.avatar.dto.request.AvatarRequest;
import com.comment.webcut.module.avatar.dto.request.CreateAvatarRequest;
import com.comment.webcut.module.avatar.dto.response.AvatarDetailResponse;
import com.comment.webcut.module.avatar.dto.response.AvatarDto;
import com.comment.webcut.module.avatar.dto.response.AvatarListResponse;
import com.comment.webcut.module.avatar.dto.response.QuestionAndAnswerDto;
import com.comment.webcut.module.avatar.event.AvatarCreatedEvent;
import com.comment.webcut.module.avatar.infrastructure.AvatarRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class AvatarService {

	private static final String AVATAR_IMAGE_DIR = "avatars/images";
	private static final String AVATAR_THUMBNAIL_DIR = "avatars/thumbnails";
	private static final String AVATAR_VOICE_DIR = "avatars/voices";
	private static final int THUMBNAIL_WIDTH = 300;
	private static final float THUMBNAIL_QUALITY = 0.8f;

	private final AvatarRepository avatarRepository;
	private final SurveyService surveyService;
	private final FileStorageService fileStorageService;
	private final FileValidationService fileValidationService;
	private final ApplicationEventPublisher eventPublisher;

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

		return AvatarDto.from(avatar, getThumbnailOrOriginalUrl(avatar));
	}

	@Transactional(readOnly = true)
	public AvatarListResponse getAllAvatars(UUID memberId, int page, int size) {
		int safePage = Math.max(page, 1);
		int safeSize = Math.max(size, 1);

		Page<Avatar> avatarPage = avatarRepository.findAllByMemberId(memberId, PageRequest.of(safePage - 1, safeSize));

		List<AvatarDto> avatars = avatarPage.getContent().stream()
			.map(avatar -> AvatarDto.from(avatar, getThumbnailOrOriginalUrl(avatar)))
			.toList();

		return AvatarListResponse.of(avatars, safePage, safeSize, avatarPage.getTotalElements());
	}

	@Transactional(readOnly = true)
	public AvatarDetailResponse getAvatarById(UUID memberId, UUID avatarId) {
		Avatar avatar = getValidatedAvatar(memberId, avatarId);

		List<QuestionAndAnswerDto> questionAndAnswers = surveyService.getSurveyAnswer(memberId, avatarId);

		return AvatarDetailResponse.from(avatar, questionAndAnswers,
			fileStorageService.getFullUrl(avatar.getImagePath()),
			fileStorageService.getFullUrl(avatar.getVoicePath()));
	}

	@Transactional
	public void deleteAvatarById(UUID memberId, UUID avatarId) {
		Avatar avatar = getValidatedAvatar(memberId, avatarId);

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
		String thumbnailPath = generateThumbnail(image);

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

	private String generateThumbnail(MultipartFile image) {
		try {
			BufferedImage resized = Thumbnails.of(image.getInputStream())
				.width(THUMBNAIL_WIDTH)
				.outputFormat("jpg")
				.asBufferedImage();

			byte[] thumbnailBytes = toProgressiveJpeg(resized);
			String filename = UUID.randomUUID() + ".jpg";
			return fileStorageService.store(thumbnailBytes, AVATAR_THUMBNAIL_DIR, filename, "image/jpeg");
		} catch (IOException e) {
			log.warn("썸네일 생성 실패, 원본 이미지를 사용합니다.", e);
			return null;
		}
	}

	private byte[] toProgressiveJpeg(BufferedImage image) throws IOException {
		ImageWriter writer = ImageIO.getImageWritersByFormatName("jpg").next();
		ImageWriteParam param = writer.getDefaultWriteParam();
		param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
		param.setCompressionQuality(THUMBNAIL_QUALITY);
		param.setProgressiveMode(ImageWriteParam.MODE_DEFAULT);

		ByteArrayOutputStream baos = new ByteArrayOutputStream();
		try (ImageOutputStream ios = ImageIO.createImageOutputStream(baos)) {
			writer.setOutput(ios);
			writer.write(null, new javax.imageio.IIOImage(image, null, null), param);
		} finally {
			writer.dispose();
		}
		return baos.toByteArray();
	}

	private String getThumbnailOrOriginalUrl(Avatar avatar) {
		String thumbnailPath = avatar.getThumbnailPath();
		if (thumbnailPath != null && !thumbnailPath.isBlank()) {
			return fileStorageService.getFullUrl(thumbnailPath);
		}
		return fileStorageService.getFullUrl(avatar.getImagePath());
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
