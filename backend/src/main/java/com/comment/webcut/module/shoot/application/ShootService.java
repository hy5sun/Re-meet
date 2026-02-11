package com.comment.webcut.module.shoot.application;

import static com.comment.webcut.common.exception.value.ErrorCode.ACCESS_DENIED;
import static com.comment.webcut.common.exception.value.ErrorCode.CAPTURE_CUT_NOT_FOUND;
import static com.comment.webcut.common.exception.value.ErrorCode.ROOM_NOT_FOUND;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.storage.application.FileStorageService;
import com.comment.webcut.common.storage.application.ThumbnailService;
import com.comment.webcut.common.util.FileUtils;
import com.comment.webcut.module.room.domain.Room;
import com.comment.webcut.module.room.infrastructure.RoomParticipantRepository;
import com.comment.webcut.module.room.infrastructure.RoomRepository;
import com.comment.webcut.module.shoot.ai.gemini.GeminiImageService;
import com.comment.webcut.module.shoot.domain.CaptureCut;
import com.comment.webcut.module.shoot.domain.ShootResult;
import com.comment.webcut.module.shoot.dto.response.AlbumPageResponse;
import com.comment.webcut.module.shoot.dto.response.CaptureCutResponse;
import com.comment.webcut.module.shoot.dto.response.RoomShootResultResponse;
import com.comment.webcut.module.shoot.dto.response.ShootResultResponse;
import com.comment.webcut.module.shoot.infrastructure.CaptureCutRepository;
import com.comment.webcut.module.shoot.infrastructure.ShootResultRepository;
import com.corundumstudio.socketio.SocketIOServer;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class ShootService {

	private final CaptureCutRepository captureCutRepository;
	private final ShootResultRepository shootResultRepository;
	private final RoomRepository roomRepository;
	private final RoomParticipantRepository roomParticipantRepository;
	private final FileStorageService fileStorageService;
	private final ThumbnailService thumbnailService;
	private final GeminiImageService geminiImageService;
	private final SocketIOServer socketIOServer;

	private static final String CUTS_DIRECTORY = "cuts";
	private static final String RESULTS_DIRECTORY = "results";
	private static final String RESULTS_THUMB_DIRECTORY = "results-thumb";
	private static final String TIMELAPSE_DIRECTORY = "timelapse";
	private static final int ALBUM_THUMB_MAX_WIDTH = 400;
	private static final float THUMB_JPEG_QUALITY = 0.8f;
	private static final String SIGNALING_NAMESPACE = "/ws-signaling";

	/**
	 * 원본 이미지를 업로드합니다 (업스케일링 없이 빠르게 저장).
	 * 재촬영 시 빠른 피드백을 위해 사용합니다.
	 */
	@Transactional
	public CaptureCutResponse uploadCaptureCut(String roomCode, UUID memberId, MultipartFile image) {
		Room room = getRoomByCode(roomCode);
		validateHost(room, memberId);

		String imageUrl = fileStorageService.store(image, CUTS_DIRECTORY);
		Integer nextCutIndex = captureCutRepository.findMaxCutIndexByRoomId(room.getId()) + 1;

		CaptureCut captureCut = CaptureCut.builder()
			.roomId(room.getId())
			.backgroundPreviewId(room.getBackgroundPreviewId())
			.cutIndex(nextCutIndex)
			.cutImageUrl(imageUrl)
			.build();

		CaptureCut saved = captureCutRepository.save(captureCut);
		return toCaptureCutResponse(saved);
	}

	/**
	 * 이미지를 AI 업스케일링 후 업로드합니다.
	 * 마음에 드는 사진을 선택했을 때 화질 향상을 위해 사용합니다.
	 * WebSocket으로 처리 상태를 브로드캐스트합니다.
	 */
	@Transactional
	public CaptureCutResponse uploadCaptureCutWithEnhance(String roomCode, UUID memberId, MultipartFile image) {
		Room room = getRoomByCode(roomCode);
		validateHost(room, memberId);

		// 업스케일링 시작 이벤트 브로드캐스트
		broadcastCutEvent(roomCode, "cut-processing", Map.of(
			"status", "processing",
			"message", "이미지 화질 향상 중..."));

		try {
			// 웹캠 이미지를 Gemini API를 통해 업스케일링
			byte[] upscaledImageBytes = geminiImageService.upscaleImage(image, null);

			// 업스케일링된 이미지를 MultipartFile로 변환
			String originalFilename = image.getOriginalFilename();
			String filename = (originalFilename != null) ? originalFilename : "upscaled_image.png";
			MultipartFile upscaledImage = FileUtils.bytesToMultipartFile(
				upscaledImageBytes,
				filename,
				"image/png");

			// 업스케일링된 이미지 저장
			String imageUrl = fileStorageService.store(upscaledImage, CUTS_DIRECTORY);
			Integer nextCutIndex = captureCutRepository.findMaxCutIndexByRoomId(room.getId()) + 1;

			CaptureCut captureCut = CaptureCut.builder()
				.roomId(room.getId())
				.backgroundPreviewId(room.getBackgroundPreviewId())
				.cutIndex(nextCutIndex)
				.cutImageUrl(imageUrl)
				.build();

			CaptureCut saved = captureCutRepository.save(captureCut);
			CaptureCutResponse response = toCaptureCutResponse(saved);

			// 업스케일링 완료 이벤트 브로드캐스트
			broadcastCutEvent(roomCode, "cut-enhanced", Map.of(
				"status", "completed",
				"message", "이미지 화질 향상 완료",
				"cutId", response.cutId().toString(),
				"cutIndex", response.cutIndex(),
				"imageUrl", response.imageUrl()));

			return response;
		} catch (Exception e) {
			log.error("Image upscaling failed: roomCode={}, error={}", roomCode, e.getMessage());
			// 실패 이벤트 브로드캐스트
			broadcastCutEvent(roomCode, "cut-enhanced", Map.of(
				"status", "failed",
				"message", "이미지 화질 향상 실패"));
			throw e;
		}
	}

	private void broadcastCutEvent(String roomCode, String eventName, Map<String, Object> data) {
		try {
			socketIOServer
				.getNamespace(SIGNALING_NAMESPACE)
				.getRoomOperations(roomCode)
				.sendEvent(eventName, data);
			log.info("Broadcast {}: roomCode={}", eventName, roomCode);
		} catch (Exception e) {
			log.warn("Failed to broadcast {}: roomCode={}, error={}", eventName, roomCode, e.getMessage());
		}
	}

	@Transactional(readOnly = true)
	public CaptureCutResponse getLatestCaptureCut(String roomCode) {
		Room room = getRoomByCode(roomCode);

		CaptureCut captureCut = captureCutRepository.findLatestByRoomId(room.getId())
			.orElseThrow(() -> new BusinessException(CAPTURE_CUT_NOT_FOUND));

		return toCaptureCutResponse(captureCut);
	}

	@Transactional
	public ShootResultResponse uploadFinalImage(String roomCode, UUID memberId, MultipartFile finalImage) {
		Room room = getRoomByCode(roomCode);
		validateParticipant(room.getId(), memberId);

		String finalImageUrl = fileStorageService.store(finalImage, RESULTS_DIRECTORY);

		String thumbnailUrl = null;
		try {
			byte[] thumbBytes = thumbnailService.generateThumbnail(finalImage, ALBUM_THUMB_MAX_WIDTH,
				THUMB_JPEG_QUALITY);
			if (thumbBytes != null) {
				String thumbFilename = UUID.randomUUID() + ".jpg";
				thumbnailUrl = fileStorageService.store(thumbBytes, RESULTS_THUMB_DIRECTORY, thumbFilename,
					"image/jpeg");
			}
		} catch (Exception e) {
			log.warn("Thumbnail generation failed for final image: roomCode={}, memberId={}", roomCode, memberId, e);
		}

		String finalThumbnailUrl = thumbnailUrl;
		ShootResult shootResult = shootResultRepository.findByRoomIdAndMemberId(room.getId(), memberId)
			.map(existing -> {
				existing.updateFinalImageUrl(finalImageUrl);
				existing.updateThumbnailImageUrl(finalThumbnailUrl);
				return existing;
			})
			.orElseGet(() -> ShootResult.builder()
				.roomId(room.getId())
				.memberId(memberId)
				.finalImageUrl(finalImageUrl)
				.thumbnailImageUrl(finalThumbnailUrl)
				.build());

		ShootResult saved = shootResultRepository.save(shootResult);
		return toShootResultResponse(saved);
	}

	@Transactional
	public ShootResultResponse uploadTimelapse(String roomCode, UUID memberId, MultipartFile timelapse) {
		Room room = getRoomByCode(roomCode);
		validateHost(room, memberId);

		String timelapseUrl = fileStorageService.store(timelapse, TIMELAPSE_DIRECTORY);

		ShootResult shootResult = shootResultRepository.findByRoomIdAndMemberId(room.getId(), memberId)
			.map(existing -> {
				existing.updateTimelapseUrl(timelapseUrl);
				return existing;
			})
			.orElseGet(() -> ShootResult.builder()
				.roomId(room.getId())
				.memberId(memberId)
				.timelapseUrl(timelapseUrl)
				.build());

		ShootResult saved = shootResultRepository.save(shootResult);
		return toShootResultResponse(saved);
	}

	@Transactional(readOnly = true)
	public RoomShootResultResponse getShootResultByRoom(String roomCode) {
		Room room = getRoomByCode(roomCode);
		List<ShootResult> results = shootResultRepository.findAllByRoomId(room.getId());

		String timelapseUrl = results.stream()
			.filter(r -> r.getMemberId().equals(room.getHostId()))
			.findFirst()
			.map(ShootResult::getTimelapseUrl)
			.map(fileStorageService::getFullUrl)
			.orElse(null);

		List<ShootResultResponse> participantResults = results.stream()
			.map(this::toShootResultResponse)
			.toList();

		return new RoomShootResultResponse(room.getId(), timelapseUrl, participantResults);
	}

	@Transactional(readOnly = true)
	public ShootResultResponse getMyShootResult(String roomCode, UUID memberId) {
		Room room = getRoomByCode(roomCode);
		return shootResultRepository.findByRoomIdAndMemberId(room.getId(), memberId)
			.map(this::toShootResultResponse)
			.orElse(null);
	}

	@Transactional(readOnly = true)
	public AlbumPageResponse getAlbumByMember(UUID memberId, int page, int size) {
		int safePage = Math.max(page, 1);
		int safeSize = Math.max(size, 1);

		List<ShootResult> allResults = shootResultRepository.findAllByMemberIdOrderByCreatedAtDesc(memberId);
		int totalCount = allResults.size();

		int fromIndex = (safePage - 1) * safeSize;
		if (fromIndex >= totalCount) {
			return new AlbumPageResponse(totalCount, Collections.emptyList());
		}
		int toIndex = Math.min(fromIndex + safeSize, totalCount);

		List<ShootResultResponse> results = allResults.subList(fromIndex, toIndex).stream()
			.map(this::toShootResultResponse)
			.toList();

		return new AlbumPageResponse(totalCount, results);
	}

	private Room getRoomByCode(String roomCode) {
		return roomRepository.findByRoomCode(roomCode)
			.orElseThrow(() -> new BusinessException(ROOM_NOT_FOUND));
	}

	private void validateHost(Room room, UUID memberId) {
		if (!room.getHostId().equals(memberId)) {
			throw new BusinessException(ACCESS_DENIED);
		}
	}

	private void validateParticipant(UUID roomId, UUID memberId) {
		roomParticipantRepository.findByRoomIdAndMemberId(roomId, memberId)
			.orElseThrow(() -> new BusinessException(ACCESS_DENIED));
	}

	private CaptureCutResponse toCaptureCutResponse(CaptureCut cut) {
		return new CaptureCutResponse(
			cut.getId(),
			cut.getCutIndex(),
			fileStorageService.getFullUrl(cut.getCutImageUrl()),
			cut.getCreatedAt());
	}

	private ShootResultResponse toShootResultResponse(ShootResult result) {
		return new ShootResultResponse(
			result.getId(),
			result.getRoomId(),
			result.getMemberId(),
			fileStorageService.getFullUrl(result.getFinalImageUrl()),
			fileStorageService.getFullUrl(result.getThumbnailImageUrl()),
			fileStorageService.getFullUrl(result.getTimelapseUrl()),
			result.getCreatedAt());
	}
}
