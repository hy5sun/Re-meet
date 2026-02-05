package com.comment.webcut.module.video.application;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.reactive.function.client.WebClient;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.storage.application.FileStorageService;
import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.avatar.domain.SurveyAnswer;
import com.comment.webcut.module.avatar.domain.SurveyOption;
import com.comment.webcut.module.avatar.domain.SurveyQuestion;
import com.comment.webcut.module.avatar.infrastructure.AvatarRepository;
import com.comment.webcut.module.avatar.infrastructure.SurveyRepository;
import com.comment.webcut.module.video.domain.Video;
import com.comment.webcut.module.video.domain.value.VideoStatus;
import com.comment.webcut.module.video.dto.VideoWebSocketMessage;
import com.comment.webcut.module.video.dto.request.VideoCompleteRequest;
import com.comment.webcut.module.video.dto.response.VideoDetailResponse;
import com.comment.webcut.module.video.dto.response.VideoGenerateResponse;
import com.comment.webcut.module.video.dto.response.VideoListResponse;
import com.comment.webcut.module.video.dto.response.VideoPromptDto;
import com.comment.webcut.module.video.dto.response.VideoStatusResponse;
import com.comment.webcut.module.video.infrastructure.VideoRepository;
import com.comment.webcut.module.video.websocket.VideoWebSocketHandler;

@Service
public class VideoService {

	private final VideoRepository videoRepository;
	private final AvatarRepository avatarRepository;
	private final SurveyRepository surveyRepository;
	private final VideoPromptBuilder promptBuilder;
	private final FileStorageService fileStorageService;
	private final VideoWebSocketHandler videoWebSocketHandler;

	private final WebClient fastApiWebClient;

	public VideoService(
		VideoRepository videoRepository,
		AvatarRepository avatarRepository,
		SurveyRepository surveyRepository,
		VideoPromptBuilder promptBuilder,
		FileStorageService fileStorageService,
		VideoWebSocketHandler videoWebSocketHandler,
		@Qualifier("fastApiWebClient")
		WebClient fastApiWebClient) {
		this.videoRepository = videoRepository;
		this.avatarRepository = avatarRepository;
		this.surveyRepository = surveyRepository;
		this.promptBuilder = promptBuilder;
		this.fileStorageService = fileStorageService;
		this.videoWebSocketHandler = videoWebSocketHandler;
		this.fastApiWebClient = fastApiWebClient;
	}

	@Transactional
	public VideoGenerateResponse generateVideo(UUID memberId, UUID avatarId) {
		// 1. 아바타 및 설문 정보 조회
		Avatar avatar = getValidatedAvatar(memberId, avatarId);

		List<SurveyAnswer> surveyAnswers = surveyRepository.findAllAnswersByAvatarId(memberId, avatarId);
		if (surveyAnswers.isEmpty()) {
			throw new BusinessException(SURVEY_ANSWER_NOT_FOUND);
		}

		List<UUID> questionIds = surveyAnswers.stream().map(SurveyAnswer::getQuestionId).distinct().toList();
		Map<UUID, SurveyQuestion> questionMap = surveyRepository.findAllQuestionsById(questionIds)
			.stream().collect(Collectors.toMap(SurveyQuestion::getId, q -> q));

		List<UUID> optionIds = surveyAnswers.stream().map(SurveyAnswer::getOptionId).filter(Objects::nonNull).distinct()
			.toList();
		Map<UUID, SurveyOption> optionMap = surveyRepository.findAllOptionsById(optionIds)
			.stream().collect(Collectors.toMap(SurveyOption::getId, o -> o));

		// 2. 프롬프트 생성
		VideoPromptDto promptData = promptBuilder.buildPrompt(avatar, surveyAnswers, questionMap, optionMap);

		// 3. Video 엔티티 생성 및 저장
		Video video = Video.builder()
			.avatarId(avatarId)
			.prompt(promptData.fullPrompt())
			.status(VideoStatus.PROCESSING)
			.build();

		Video savedVideo = videoRepository.save(video);

		// 4. FastAPI 비동기 호출
		callFastApi(savedVideo.getId(), promptData.fullPrompt(), fileStorageService.getFullUrl(avatar.getImagePath()));

		// 5. 즉시 202 응답 반환
		return new VideoGenerateResponse(savedVideo.getId(), savedVideo.getStatus());
	}

	private void callFastApi(UUID videoId, String prompt, String imageUrl) {
		Map<String, String> requestBody = Map.of(
			"video_id", videoId.toString(),
			"prompt", prompt,
			"image_url", imageUrl);

		// fastApiWebClient에 baseUrl이 이미 설정되어 있으므로, uri에는 상대 경로만 사용합니다.
		fastApiWebClient.post()
			.uri("/ai/videos/generate")
			.bodyValue(requestBody)
			.retrieve()
			.bodyToMono(Void.class)
			.doOnError(e -> {
				// 트랜잭션 분리를 위해 이 안에서 다시 조회
				videoRepository.findById(videoId).ifPresent(video -> {
					video.fail();
					videoRepository.save(video);
				});
			})
			.subscribe();
	}

	@Transactional
	public void completeVideo(UUID videoId, VideoCompleteRequest request) {
		Video video = videoRepository.findById(videoId)
			.orElseThrow(() -> new BusinessException(AVATAR_VIDEO_NOT_FOUND)); // 적절한 에러코드로 변경 필요

		video.complete(request.idlePosePath(), request.actionPosePath());
		videoRepository.save(video);

		videoWebSocketHandler.push(videoId, VideoWebSocketMessage.from(video));
	}

	@Transactional
	public void failVideo(UUID videoId) {
		Video video = videoRepository.findById(videoId)
			.orElseThrow(() -> new BusinessException(AVATAR_VIDEO_NOT_FOUND));

		video.fail();

		videoRepository.save(video);

		videoWebSocketHandler.push(videoId, VideoWebSocketMessage.from(video));
	}

	@Transactional(readOnly = true)
	public VideoStatusResponse getAvatarVideoStatus(UUID memberId, UUID videoId) {
		Video video = videoRepository.findById(videoId)
			.orElseThrow(() -> new BusinessException(AVATAR_VIDEO_NOT_FOUND));

		getValidatedAvatar(memberId, video.getAvatarId());

		String idlePoseUrl = fileStorageService.getFullUrl(video.getIdlePosePath());
		String actionPoseUrl = fileStorageService.getFullUrl(video.getActionPosePath());

		return new VideoStatusResponse(video.getStatus(), idlePoseUrl, actionPoseUrl);
	}

	@Transactional(readOnly = true)
	public VideoListResponse getAllAvatarVideosByAvatarId(UUID memberId, UUID avatarId, int page, int size) {
		getValidatedAvatar(memberId, avatarId);

		PageRequest pageRequest = PageRequest.of(Math.max(0, page - 1), Math.max(1, size));
		Page<Video> videoPage = videoRepository.findAllByAvatarIdExcludingFailed(avatarId, pageRequest);

		List<VideoDetailResponse> videoDetails = videoPage.getContent().stream()
			.map(video -> {
				String idleUrl = fileStorageService.getFullUrl(video.getIdlePosePath());
				String actionUrl = fileStorageService.getFullUrl(video.getActionPosePath());
				return VideoDetailResponse.from(video, idleUrl, actionUrl);
			})
			.toList();

		return VideoListResponse.of(videoDetails, page, size, videoPage.getTotalElements());
	}

	@Transactional(readOnly = true)
	public VideoDetailResponse getAvatarVideoById(UUID memberId, UUID videoId) {
		Video video = videoRepository.findById(videoId)
			.orElseThrow(() -> new BusinessException(AVATAR_VIDEO_NOT_FOUND));

		getValidatedAvatar(memberId, video.getAvatarId());

		String idleUrl = fileStorageService.getFullUrl(video.getIdlePosePath());
		String actionUrl = fileStorageService.getFullUrl(video.getActionPosePath());

		return VideoDetailResponse.from(video, idleUrl, actionUrl);
	}

	@Transactional
	public void deleteAvatarVideoById(UUID memberId, UUID videoId) {
		Video video = videoRepository.findById(videoId)
			.orElseThrow(() -> new BusinessException(AVATAR_VIDEO_NOT_FOUND));
		getValidatedAvatar(memberId, video.getAvatarId()); // 권한 검증

		if (video.getIdlePosePath() != null) {
			fileStorageService.delete(video.getIdlePosePath());
		}
		if (video.getActionPosePath() != null) {
			fileStorageService.delete(video.getActionPosePath());
		}

		videoRepository.delete(video);
	}

	private Avatar getValidatedAvatar(UUID memberId, UUID avatarId) {
		Avatar avatar = avatarRepository.findById(avatarId)
			.orElseThrow(() -> new BusinessException(AVATAR_NOT_FOUND));

		if (!avatar.getMemberId().equals(memberId)) {
			throw new BusinessException(AVATAR_ACCESS_FORBIDDEN);
		}

		return avatar;
	}
}
