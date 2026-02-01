package com.comment.webcut.module.background.application;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.storage.FileStorageProperties;
import com.comment.webcut.common.storage.application.FileStorageService;
import com.comment.webcut.common.storage.application.FileValidationService;
import com.comment.webcut.module.background.domain.BackgroundColor;
import com.comment.webcut.module.background.domain.BackgroundPreview;
import com.comment.webcut.module.background.domain.BackgroundUpload;
import com.comment.webcut.module.background.domain.value.BackgroundType;
import com.comment.webcut.module.background.dto.request.BackgroundColorRequest;
import com.comment.webcut.module.background.dto.response.BackgroundColorDetail;
import com.comment.webcut.module.background.dto.response.BackgroundPreviewResponse;
import com.comment.webcut.module.background.dto.response.BackgroundUploadDetail;
import com.comment.webcut.module.background.infrastructure.BackgroundColorRepository;
import com.comment.webcut.module.background.infrastructure.BackgroundPreviewRepository;
import com.comment.webcut.module.background.infrastructure.BackgroundUploadRepository;
import com.comment.webcut.module.room.application.RoomService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BackgroundService {

	private final BackgroundPreviewRepository backgroundPreviewRepository;
	private final BackgroundColorRepository backgroundColorRepository;
	private final BackgroundUploadRepository backgroundUploadRepository;
	private final RoomService roomService;
	private final FileStorageService fileStorageService;
	private final FileStorageProperties storageProperties;
	private final FileValidationService fileValidationService;

	/**
	 * 단색 배경을 설정한다.
	 *
	 * @param roomCode 방 코드
	 * @param request 색상 코드 요청
	 * @return 생성된 배경 정보
	 */
	@Transactional
	public BackgroundPreviewResponse createColorBackground(
		String roomCode, BackgroundColorRequest request) {

		UUID roomId = roomService.getRoomByCode(roomCode).id();

		BackgroundPreview preview = BackgroundPreview.builder()
			.roomId(roomId)
			.backgroundType(BackgroundType.COLOR)
			.build();
		BackgroundPreview savedPreview = backgroundPreviewRepository.save(preview);

		BackgroundColor color = BackgroundColor.builder()
			.backgroundPreviewId(savedPreview.getId())
			.colorCode(request.colorCode())
			.build();
		backgroundColorRepository.save(color);

		roomService.updateBackgroundPreview(roomId, savedPreview.getId());

		log.info("색상 배경 생성: roomCode={}, previewId={}", roomCode, savedPreview.getId());

		return BackgroundPreviewResponse.of(
			savedPreview,
			new BackgroundColorDetail(request.colorCode()));
	}

	/**
	 * 이미지를 업로드하여 배경으로 설정한다.
	 *
	 * @param roomCode 방 코드
	 * @param file 업로드할 이미지 파일
	 * @return 생성된 배경 정보
	 */
	@Transactional
	public BackgroundPreviewResponse createUploadBackground(String roomCode, MultipartFile file) {
		fileValidationService.validate(file);

		UUID roomId = roomService.getRoomByCode(roomCode).id();

		String fileKey = fileStorageService.store(file, "backgrounds");

		BackgroundPreview preview = BackgroundPreview.builder()
			.roomId(roomId)
			.backgroundType(BackgroundType.UPLOAD)
			.build();
		BackgroundPreview savedPreview = backgroundPreviewRepository.save(preview);

		BackgroundUpload upload = BackgroundUpload.builder()
			.backgroundPreviewId(savedPreview.getId())
			.imageKey(fileKey)
			.build();
		backgroundUploadRepository.save(upload);

		roomService.updateBackgroundPreview(roomId, savedPreview.getId());

		log.info("업로드 배경 생성: roomCode={}, previewId={}", roomCode, savedPreview.getId());

		return BackgroundPreviewResponse.of(
			savedPreview,
			BackgroundUploadDetail.from(fileKey, storageProperties.baseUrl()));
	}

	/**
	 * 방의 모든 배경 목록을 조회한다.
	 *
	 * @param roomCode 방 코드
	 * @return 배경 목록
	 */
	public List<BackgroundPreviewResponse> getBackgrounds(String roomCode) {
		UUID roomId = roomService.getRoomByCode(roomCode).id();

		List<BackgroundPreview> previews = backgroundPreviewRepository
			.findByRoomIdOrderByCreatedAtDesc(roomId);

		return previews.stream()
			.map(this::toResponse)
			.toList();
	}

	/**
	 * 방의 현재(최신) 배경을 조회한다.
	 *
	 * @param roomCode 방 코드
	 * @return 현재 배경 정보
	 */
	public BackgroundPreviewResponse getLatestBackground(String roomCode) {
		UUID roomId = roomService.getRoomByCode(roomCode).id();

		BackgroundPreview preview = backgroundPreviewRepository
			.findFirstByRoomIdOrderByCreatedAtDesc(roomId)
			.orElseThrow(() -> new BusinessException(BACKGROUND_NOT_FOUND));

		return toResponse(preview);
	}

	private BackgroundPreviewResponse toResponse(BackgroundPreview preview) {
		Object detail = switch (preview.getBackgroundType()) {
			case COLOR -> backgroundColorRepository
				.findByBackgroundPreviewId(preview.getId())
				.map(c -> (Object)new BackgroundColorDetail(c.getColorCode()))
				.orElse(null);
			case UPLOAD -> backgroundUploadRepository
				.findByBackgroundPreviewId(preview.getId())
				.map(u -> (Object)BackgroundUploadDetail.from(
					u.getImageKey(), storageProperties.baseUrl()))
				.orElse(null);
		};

		return BackgroundPreviewResponse.of(preview, detail);
	}
}
