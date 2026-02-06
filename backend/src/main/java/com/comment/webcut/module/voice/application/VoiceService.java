package com.comment.webcut.module.voice.application;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StopWatch;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.ExchangeStrategies;
import org.springframework.web.reactive.function.client.WebClient;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.comment.webcut.common.storage.application.FileStorageService;
import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.avatar.domain.SurveyAnswer;
import com.comment.webcut.module.avatar.domain.SurveyOption;
import com.comment.webcut.module.avatar.domain.SurveyQuestion;
import com.comment.webcut.module.avatar.domain.value.QuestionCategory;
import com.comment.webcut.module.avatar.infrastructure.AvatarRepository;
import com.comment.webcut.module.avatar.infrastructure.SurveyRepository;
import com.comment.webcut.module.voice.domain.Voice;
import com.comment.webcut.module.voice.domain.value.VoiceType;
import com.comment.webcut.module.voice.dto.response.VoiceCloneResult;
import com.comment.webcut.module.voice.dto.response.VoiceResponse;
import com.comment.webcut.module.voice.infrastructure.VoiceRepository;

import lombok.extern.slf4j.Slf4j;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

@Slf4j
@Service
public class VoiceService {

	private static final String UPLOAD_ENDPOINT = "/v1/files/upload";
	private static final String VOICE_CLONE_ENDPOINT = "/v1/voice_clone";
	private static final String T2A_ENDPOINT = "/v1/t2a_v2";
	private static final String DELETE_VOICE_ENDPOINT = "/v1/delete_voice";
	private static final String GET_VOICE_ENDPOINT = "/v1/get_voice";
	private static final String VOICE_DIRECTORY = "voices";

	private final WebClient minimaxWebClient;
	private final AvatarRepository avatarRepository;
	private final VoiceRepository voiceRepository;
	private final FileStorageService fileStorageService;
	private final SurveyRepository surveyRepository;

	public VoiceService(
		@Qualifier("minimaxWebClient")
		WebClient minimaxWebClient,
		AvatarRepository avatarRepository,
		VoiceRepository voiceRepository,
		FileStorageService fileStorageService,
		SurveyRepository surveyRepository) {
		this.minimaxWebClient = minimaxWebClient;
		this.avatarRepository = avatarRepository;
		this.voiceRepository = voiceRepository;
		this.fileStorageService = fileStorageService;
		this.surveyRepository = surveyRepository;
	}

	/**
	 * 음성 클론 비동기 실행 (아바타 생성 시 호출)
	 *
	 * 아바타 생성 후 백그라운드에서 음성 클로닝을 실행합니다.
	 * GCP에 저장된 voicePath에서 음성 파일을 다운로드하여 처리합니다.
	 *
	 * @param avatarId Avatar ID
	 */
	@Async
	public void processVoiceCloningAsync(UUID avatarId) {
		log.info("========================================");
		log.info("비동기 음성 클론 시작 - avatarId: {}", avatarId);
		log.info("========================================");

		try {
			Avatar avatar = avatarRepository.findById(avatarId)
				.orElseThrow(() -> new IllegalStateException("Avatar를 찾을 수 없습니다. ID: " + avatarId));

			String voicePath = avatar.getVoicePath();
			if (voicePath == null || voicePath.isBlank()) {
				log.warn("Avatar에 voicePath가 없습니다. 음성 클로닝 스킵 - avatarId: {}", avatarId);
				return;
			}

			// GCP에서 음성 파일 다운로드
			String voiceFileUrl = fileStorageService.getFullUrl(voicePath);
			byte[] voiceFileBytes = downloadFile(voiceFileUrl);
			String fileName = extractFileName(voicePath);

			log.info("음성 파일 다운로드 완료 - 크기: {} bytes, 파일명: {}", voiceFileBytes.length, fileName);

			// 음성 클로닝 실행
			processVoiceCloningInternal(avatarId, avatar, voiceFileBytes, fileName);

			log.info("========================================");
			log.info("비동기 음성 클론 완료 - avatarId: {}", avatarId);
			log.info("========================================");

		} catch (Exception e) {
			log.error("비동기 음성 클론 실패 - avatarId: {}, error: {}", avatarId, e.getMessage(), e);
		}
	}

	@Transactional(readOnly = true)
	public VoiceResponse getVoiceByType(UUID avatarId, VoiceType voiceType) {
		String audioPath = voiceRepository.findVoiceUrlByAvatarIdAndVoiceType(avatarId, voiceType)
			.orElseThrow(() -> new BusinessException(VOICE_NOT_FOUND));
		String voiceUrl = fileStorageService.getFullUrl(audioPath);
		return VoiceResponse.of(voiceType, voiceUrl);
	}

	/**
	 * 음성 클론 내부 로직 (byte[] 기반)
	 */
	private void processVoiceCloningInternal(UUID avatarId, Avatar avatar, byte[] voiceFileBytes, String fileName) {
		StopWatch stopWatch = new StopWatch("음성 클론 내부 플로우");
		stopWatch.start("전체");

		String voiceId = null;
		try {
			// 1. 파일 업로드 (voice_clone용)
			Long voiceCloneFileId = getOrUploadVoiceCloneFileId(avatar, voiceFileBytes, fileName);
			log.info("[1단계] 파일 업로드 완료 - voiceCloneFileId: {}", voiceCloneFileId);

			// 2. 보이스 모델 생성
			voiceId = "voice_" + avatarId.toString().substring(0, 8) + "_" + System.currentTimeMillis();
			createVoiceModel(voiceCloneFileId, voiceId);
			log.info("[2단계] 보이스 모델 생성 완료 - voiceId: {}", voiceId);

			// 3. LANGUAGE_STYLE 설문 답변에서 존댓말/반말 여부 확인
			boolean isFormal = isFormalLanguageStyle(avatar.getMemberId(), avatarId);
			log.info("[3단계] 언어 스타일 확인 완료 - isFormal: {}", isFormal);

			// 4. 3개 텍스트로 음성 생성 및 저장
			for (VoiceType voiceType : VoiceType.values()) {
				log.info("[4단계] {} 음성 생성 시작", voiceType.name());

				// T2A API로 음성 생성 (언어 스타일에 따른 텍스트 사용)
				byte[] audioBytes = generateAudio(voiceId, voiceType.getText(isFormal));

				// GCP에 업로드
				String audioFileName = avatarId + "_" + voiceType.name().toLowerCase() + "_"
					+ System.currentTimeMillis()
					+ ".mp3";
				String audioPath = fileStorageService.store(audioBytes, VOICE_DIRECTORY, audioFileName, "audio/mpeg");
				log.info("[4단계] {} 음성 저장 완료 - path: {}", voiceType.name(), audioPath);

				// DB 저장 (기존 데이터가 있으면 업데이트)
				Voice voiceMessage = voiceRepository
					.findByAvatarIdAndVoiceType(avatarId, voiceType)
					.map(existing -> {
						existing.updateAudioPath(audioPath);
						return existing;
					})
					.orElse(Voice.builder()
						.avatarId(avatarId)
						.voiceType(voiceType)
						.audioPath(audioPath)
						.build());

				voiceRepository.save(voiceMessage);
			}

			stopWatch.stop();
			log.info("음성 클론 내부 플로우 완료 - 총 소요시간: {}ms", stopWatch.getTotalTimeMillis());

		} finally {
			// 5. 보이스 모델 삭제 (필수)
			if (voiceId != null) {
				try {
					deleteVoiceModel(voiceId);
					log.info("[5단계] 보이스 모델 삭제 완료 - voiceId: {}", voiceId);
				} catch (Exception e) {
					log.error("[5단계] 보이스 모델 삭제 실패 - voiceId: {}, error: {}", voiceId, e.getMessage());
				}
			}
		}
	}

	/**
	 * voice_clone용 fileId 조회 또는 업로드
	 */
	private Long getOrUploadVoiceCloneFileId(Avatar avatar, byte[] voiceFileBytes, String fileName) {
		String existingFileId = avatar.getMinimaxFileId();

		if (existingFileId != null && !existingFileId.isBlank()) {
			log.info("기존 minimaxFileId 재사용: {}", existingFileId);
			return Long.parseLong(existingFileId);
		}

		Long fileId = uploadFileToMinimax(voiceFileBytes, fileName, "voice_clone");

		// Avatar에 minimaxFileId 저장
		avatar.updateMinimaxFileId(String.valueOf(fileId));
		avatarRepository.save(avatar);

		log.info("새 minimaxFileId 저장: {}", fileId);
		return fileId;
	}

	/**
	 * LANGUAGE_STYLE 설문 답변에서 존댓말 여부 확인
	 *
	 * @return true: 존댓말(formal), false: 반말(informal)
	 */
	private boolean isFormalLanguageStyle(UUID memberId, UUID avatarId) {
		List<SurveyAnswer> answers = surveyRepository.findAllAnswersByAvatarId(memberId, avatarId);
		if (answers.isEmpty()) {
			return false; // 기본값: 반말
		}

		List<UUID> questionIds = answers.stream()
			.map(SurveyAnswer::getQuestionId)
			.distinct()
			.toList();
		List<SurveyQuestion> questions = surveyRepository.findAllQuestionsById(questionIds);

		// LANGUAGE_STYLE 카테고리 질문 찾기
		Map<UUID, SurveyQuestion> languageStyleQuestionMap = questions.stream()
			.filter(q -> q.getCategory() == QuestionCategory.LANGUAGE_STYLE)
			.collect(Collectors.toMap(SurveyQuestion::getId, Function.identity()));

		if (languageStyleQuestionMap.isEmpty()) {
			return false; // 기본값: 반말
		}

		// LANGUAGE_STYLE 답변의 optionId 수집
		List<UUID> optionIds = answers.stream()
			.filter(a -> languageStyleQuestionMap.containsKey(a.getQuestionId()))
			.filter(a -> a.getOptionId() != null)
			.map(SurveyAnswer::getOptionId)
			.toList();

		if (optionIds.isEmpty()) {
			return false; // 기본값: 반말
		}

		// 옵션 조회하여 존댓말 여부 확인
		List<SurveyOption> options = surveyRepository.findAllOptionsById(optionIds);
		for (SurveyOption option : options) {
			String optionText = option.getContent();
			if (optionText != null && (optionText.contains("존댓말") || optionText.contains("formal"))) {
				return true;
			}
		}

		return false; // 기본값: 반말
	}

	/**
	 * 보이스 모델 생성 (voice_clone API)
	 *
	 * @param fileId  voice_clone purpose로 업로드된 파일 ID
	 * @param voiceId 생성할 voice model ID
	 */
	private void createVoiceModel(Long fileId, String voiceId) {
		Map<String, Object> requestBody = Map.of(
			"file_id", fileId,
			"voice_id", voiceId);

		@SuppressWarnings("unchecked") Map<String, Object> response = minimaxWebClient.post()
			.uri(VOICE_CLONE_ENDPOINT)
			.contentType(MediaType.APPLICATION_JSON)
			.bodyValue(requestBody)
			.retrieve()
			.bodyToMono(Map.class)
			.block();

		if (response == null) {
			throw new IllegalStateException("보이스 모델 생성 응답이 null입니다.");
		}

		// 에러 체크
		@SuppressWarnings("unchecked") Map<String, Object> baseResp = (Map<String, Object>)response.get("base_resp");
		if (baseResp != null) {
			Integer statusCode = (Integer)baseResp.get("status_code");
			if (statusCode != null && statusCode != 0) {
				log.error("보이스 모델 생성 실패 - status_code: {}, status_msg: {}", statusCode, baseResp.get("status_msg"));
				if (statusCode == 2052) {
					throw new BusinessException(ErrorCode.INSUFFICIENT_VOICE);
				}
				throw new IllegalStateException(
					"보이스 모델 생성 실패 - status_code: " + statusCode + ", status_msg: " + baseResp.get("status_msg"));
			}
		}

		log.info("보이스 모델 생성 응답: {}", response);
	}

	/**
	 * 모든 Voice Slot 목록 조회 (voice_cloning 타입만)
	 */
	@SuppressWarnings("unchecked")
	public List<Map<String, Object>> listAllVoices() {
		Map<String, Object> requestBody = Map.of("voice_type", "voice_cloning");

		Map<String, Object> response = minimaxWebClient.post()
			.uri(GET_VOICE_ENDPOINT)
			.contentType(MediaType.APPLICATION_JSON)
			.bodyValue(requestBody)
			.retrieve()
			.bodyToMono(Map.class)
			.block();

		if (response == null) {
			return List.of();
		}

		log.info("Voice 목록 조회 응답: {}", response);

		// 응답 구조: { voice_cloning: [...] } 또는 { voices: [...] }
		List<Map<String, Object>> voices = (List<Map<String, Object>>)response.get("voice_cloning");
		if (voices == null) {
			voices = (List<Map<String, Object>>)response.get("voices");
		}
		return voices != null ? voices : List.of();
	}

	/**
	 * 모든 Voice Slot 삭제 (관리용)
	 */
	public int deleteAllVoices() {
		List<Map<String, Object>> voices = listAllVoices();

		log.info("========================================");
		log.info("전체 Voice Slot 삭제 시작 - 총 {}개", voices.size());
		log.info("========================================");

		int deletedCount = 0;
		for (Map<String, Object> voice : voices) {
			String voiceId = (String)voice.get("voice_id");
			if (voiceId != null) {
				try {
					deleteVoiceModel(voiceId);
					deletedCount++;
					log.info("삭제 완료: {}", voiceId);
				} catch (Exception e) {
					log.error("삭제 실패: {} - {}", voiceId, e.getMessage());
				}
			}
		}

		log.info("========================================");
		log.info("전체 Voice Slot 삭제 완료 - {}개 삭제됨", deletedCount);
		log.info("========================================");

		return deletedCount;
	}

	/**
	 * T2A API로 음성 생성
	 */
	private byte[] generateAudio(String voiceId, String text) {
		Map<String, Object> requestBody = Map.of(
			"model", "speech-02-hd",
			"text", text,
			"voice_setting", Map.of(
				"voice_id", voiceId,
				"speed", 1.0,
				"vol", 1.0,
				"pitch", 0),
			"audio_setting", Map.of(
				"sample_rate", 32000,
				"bitrate", 128000,
				"format", "mp3"));

		@SuppressWarnings("unchecked") Map<String, Object> response = minimaxWebClient.post()
			.uri(T2A_ENDPOINT)
			.contentType(MediaType.APPLICATION_JSON)
			.bodyValue(requestBody)
			.retrieve()
			.bodyToMono(Map.class)
			.block();

		if (response == null) {
			throw new IllegalStateException("T2A 응답이 null입니다.");
		}

		// 응답에서 audio_file (hex string) 추출
		@SuppressWarnings("unchecked") Map<String, Object> data = (Map<String, Object>)response.get("data");
		if (data == null) {
			throw new IllegalStateException("T2A 응답에 data가 없습니다. 응답: " + response);
		}

		String audioHex = (String)data.get("audio");
		if (audioHex == null || audioHex.isBlank()) {
			throw new IllegalStateException("T2A 응답에 audio가 없습니다. 응답: " + response);
		}

		return hexToBytes(audioHex);
	}

	/**
	 * 보이스 모델 삭제
	 */
	private void deleteVoiceModel(String voiceId) {
		Map<String, Object> requestBody = Map.of(
			"voice_id", voiceId,
			"voice_type", "voice_cloning");

		@SuppressWarnings("unchecked") Map<String, Object> response = minimaxWebClient.post()
			.uri(DELETE_VOICE_ENDPOINT)
			.contentType(MediaType.APPLICATION_JSON)
			.bodyValue(requestBody)
			.retrieve()
			.bodyToMono(Map.class)
			.block();

		// 응답 확인
		if (response != null) {
			@SuppressWarnings("unchecked") Map<String, Object> baseResp = (Map<String, Object>)response
				.get("base_resp");
			if (baseResp != null) {
				Integer statusCode = (Integer)baseResp.get("status_code");
				if (statusCode != null && statusCode != 0) {
					log.error("보이스 삭제 API 에러 - voice_id: {}, status_code: {}, status_msg: {}",
						voiceId, statusCode, baseResp.get("status_msg"));
				}
			}
		}

		log.info("보이스 모델 삭제 요청 완료 - voiceId: {}", voiceId);
	}

	/**
	 * Hex 문자열을 byte 배열로 변환
	 */
	private byte[] hexToBytes(String hex) {
		int len = hex.length();
		byte[] data = new byte[len / 2];
		for (int i = 0; i < len; i += 2) {
			data[i / 2] = (byte)((Character.digit(hex.charAt(i), 16) << 4)
				+ Character.digit(hex.charAt(i + 1), 16));
		}
		return data;
	}

	/**
	 * 3개의 텍스트에 대해 음성 클론을 병렬로 실행
	 *
	 * <p>
	 * 각 텍스트에 대해 동시에 API를 호출하여 총 소요 시간을 단축합니다.
	 * 예: 개별 9초 x 3 = 27초 → 병렬 실행 시 약 9~10초
	 * </p>
	 *
	 * @param avatarId 테스트할 Avatar ID
	 * @param texts    음성으로 변환할 텍스트 목록 (최대 3개 권장)
	 * @return 병렬 처리된 음성 클론 결과 목록
	 */
	public List<VoiceCloneResult> testVoiceCloneParallel(UUID avatarId, List<String> texts) {
		StopWatch totalStopWatch = new StopWatch("병렬 처리 전체");

		log.info("========================================");
		log.info("Minimax 음성 클론 병렬 처리 시작 ({}개)", texts.size());
		log.info("========================================");

		totalStopWatch.start("전체");

		try {
			// 1. Avatar 조회 및 파일 다운로드 (공통 작업 - 1회만 수행)
			Avatar avatar = avatarRepository.findById(avatarId)
				.orElseThrow(() -> new IllegalStateException("Avatar를 찾을 수 없습니다. ID: " + avatarId));

			String voicePath = avatar.getVoicePath();
			if (voicePath == null || voicePath.isBlank()) {
				throw new IllegalStateException("Avatar에 voicePath가 설정되어 있지 않습니다.");
			}

			String voiceFileUrl = fileStorageService.getFullUrl(voicePath);

			byte[] voiceFileBytes = downloadFile(voiceFileUrl);
			String fileName = extractFileName(voicePath);

			log.info("파일 다운로드 완료 - 크기: {} bytes", voiceFileBytes.length);

			// 2. 파일 업로드 (공통 작업 - 1회만 수행)
			Long fileId = uploadFileToMinimax(voiceFileBytes, fileName, "voice_clone");
			log.info("Minimax 파일 업로드 완료 - file_id: {}", fileId);

			// 3. 병렬로 보이스 클론 요청
			log.info("병렬 보이스 클론 시작 - {}개 텍스트", texts.size());

			// voiceId들을 미리 생성해서 추적
			List<String> voiceIds = new ArrayList<>();
			List<Mono<VoiceCloneResult>> monos = texts.stream()
				.map(text -> {
					String voiceId = "voice_" + System.currentTimeMillis() + "_" + UUID.randomUUID().toString()
						.substring(0, 8);
					voiceIds.add(voiceId);
					return requestVoiceCloneAsync(fileId, voiceId, text)
						.subscribeOn(Schedulers.boundedElastic());
				})
				.toList();

			List<VoiceCloneResult> results = null;
			try {
				// 모든 Mono를 병렬로 실행하고 결과를 수집
				results = Mono.zip(monos, array -> {
					List<VoiceCloneResult> list = new ArrayList<>();
					for (Object obj : array) {
						list.add((VoiceCloneResult)obj);
					}
					return list;
				}).block();

				totalStopWatch.stop();

				// 결과 요약
				log.info("========================================");
				log.info("병렬 처리 결과 요약");
				log.info("========================================");
				for (int i = 0; i < results.size(); i++) {
					log.info("[{}] voice_id: {}, demo_audio: {}",
						i + 1, results.get(i).voiceId(), results.get(i).demoAudioUrl());
				}
				log.info("----------------------------------------");
				log.info("총 소요 시간: {}ms ({}개 병렬 처리)", totalStopWatch.getTotalTimeMillis(), texts.size());
				log.info("========================================");

				return results;
			} finally {
				// 테스트 후 생성된 voice 삭제 (Slot 정리)
				log.info("테스트 후 Voice Slot 정리 시작 - {}개", voiceIds.size());
				for (String voiceId : voiceIds) {
					try {
						deleteVoiceModel(voiceId);
					} catch (Exception ex) {
						log.warn("Voice 삭제 실패: {} - {}", voiceId, ex.getMessage());
					}
				}
				log.info("테스트 후 Voice Slot 정리 완료");
			}

		} catch (Exception e) {
			log.error("병렬 처리 실패: {}", e.getMessage(), e);
			if (totalStopWatch.isRunning()) {
				totalStopWatch.stop();
			}
			throw new RuntimeException("음성 클론 병렬 처리 실패", e);
		}
	}

	/**
	 * [API 2] Minimax 보이스 클론 요청 (비동기 버전)
	 *
	 * @param fileId  API 1에서 받은 file_id
	 * @param voiceId 생성할 voice_id
	 * @param text    변환할 텍스트
	 * @return Mono<VoiceCloneResult>
	 */
	private Mono<VoiceCloneResult> requestVoiceCloneAsync(Long fileId, String voiceId, String text) {
		Map<String, Object> requestBody = Map.of(
			"file_id", fileId,
			"voice_id", voiceId,
			"model", "speech-01-turbo",
			"text", text);

		return minimaxWebClient.post()
			.uri(VOICE_CLONE_ENDPOINT)
			.contentType(MediaType.APPLICATION_JSON)
			.bodyValue(requestBody)
			.retrieve()
			.bodyToMono(Map.class)
			.map(response -> {
				@SuppressWarnings("unchecked") Map<String, Object> resp = (Map<String, Object>)response;

				// 에러 체크
				@SuppressWarnings("unchecked") Map<String, Object> baseResp = (Map<String, Object>)resp
					.get("base_resp");
				if (baseResp != null) {
					Integer statusCode = (Integer)baseResp.get("status_code");
					if (statusCode != null && statusCode != 0) {
						log.error("보이스 클론 API 에러 - voice_id: {}, status_code: {}, status_msg: {}",
							voiceId, statusCode, baseResp.get("status_msg"));
						log.error("전체 응답: {}", resp);

						// status_code 2052: 음성 부족 에러
						if (statusCode == 2052) {
							throw new BusinessException(ErrorCode.INSUFFICIENT_VOICE);
						}
					}
				}

				String demoAudioUrl = (String)resp.get("demo_audio");
				log.info("보이스 클론 완료 - voice_id: {}, demo_audio: {}", voiceId,
					demoAudioUrl != null ? demoAudioUrl.substring(0, Math.min(50, demoAudioUrl.length())) + "..."
						: "null");
				return new VoiceCloneResult(UUID.randomUUID(), demoAudioUrl);
			})
			.doOnError(e -> log.error("보이스 클론 실패 - voice_id: {}, error: {}", voiceId, e.getMessage()));
	}

	/**
	 * URL에서 파일을 다운로드하여 byte[]로 반환
	 */
	private byte[] downloadFile(String fileUrl) {
		// 대용량 파일 다운로드를 위해 버퍼 크기 설정 (10MB)
		ExchangeStrategies strategies = ExchangeStrategies.builder()
			.codecs(configurer -> configurer.defaultCodecs().maxInMemorySize(10 * 1024 * 1024))
			.build();

		return WebClient.builder()
			.exchangeStrategies(strategies)
			.build()
			.get()
			.uri(fileUrl)
			.retrieve()
			.bodyToMono(byte[].class)
			.block();
	}

	/**
	 * 파일 경로에서 파일명 추출
	 */
	private String extractFileName(String filePath) {
		int lastSlash = filePath.lastIndexOf('/');
		return lastSlash >= 0 ? filePath.substring(lastSlash + 1) : filePath;
	}

	/**
	 * [API 1] Minimax 파일 업로드
	 *
	 * @param fileBytes 업로드할 파일 바이트 배열
	 * @param fileName  파일명
	 * @param purpose   업로드 목적 ("voice_clone" 또는 "prompt_audio")
	 * @return file_id
	 */
	private Long uploadFileToMinimax(byte[] fileBytes, String fileName, String purpose) {
		// ByteArrayResource에서 getFilename()을 오버라이드해야 multipart 전송 시 에러가 발생하지 않음
		ByteArrayResource fileResource = new ByteArrayResource(fileBytes) {
			@Override
			public String getFilename() {
				return fileName;
			}
		};

		MultipartBodyBuilder builder = new MultipartBodyBuilder();
		builder.part("purpose", purpose);
		builder.part("file", fileResource)
			.filename(fileName)
			.contentType(MediaType.APPLICATION_OCTET_STREAM);

		@SuppressWarnings("unchecked") Map<String, Object> response = minimaxWebClient.post()
			.uri(UPLOAD_ENDPOINT)
			.contentType(MediaType.MULTIPART_FORM_DATA)
			.body(BodyInserters.fromMultipartData(builder.build()))
			.retrieve()
			.bodyToMono(Map.class)
			.block();

		if (response == null) {
			throw new IllegalStateException("파일 업로드 응답이 null입니다.");
		}

		// 응답 구조: {file: {file_id: ...}, base_resp: {...}}
		@SuppressWarnings("unchecked") Map<String, Object> fileObj = (Map<String, Object>)response.get("file");
		if (fileObj == null || !fileObj.containsKey("file_id")) {
			throw new IllegalStateException("파일 업로드 응답에서 file_id를 찾을 수 없습니다. 응답: " + response);
		}

		Object fileIdObj = fileObj.get("file_id");
		if (fileIdObj instanceof Number) {
			return ((Number)fileIdObj).longValue();
		}
		return Long.parseLong(fileIdObj.toString());
	}
}
