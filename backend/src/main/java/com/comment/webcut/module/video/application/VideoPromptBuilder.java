package com.comment.webcut.module.video.application;

import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.avatar.domain.SurveyAnswer;
import com.comment.webcut.module.avatar.domain.SurveyOption;
import com.comment.webcut.module.avatar.domain.SurveyQuestion;
import com.comment.webcut.module.avatar.domain.value.QuestionCategory;
import com.comment.webcut.module.video.domain.Pose;
import com.comment.webcut.module.video.domain.value.Personality;
import com.comment.webcut.module.video.domain.value.PoseType;
import com.comment.webcut.module.video.dto.response.VideoPromptDto;
import com.comment.webcut.module.video.infrastructure.PoseRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class VideoPromptBuilder {

	// 16:9 비율 + 얼굴 보존 강화
	private static final String BASE_PROMPT =
		"Aspect Ratio: 16:9 Cinematic Widescreen. " +
			"A high-quality, photorealistic video of the person in the input image. " +
			"CRITICAL IDENTITY LOCK: The person's identity must remain EXACTLY the same as the input image. " +
			"Lock facial geometry and landmarks: same face shape, eye size/position, nose shape, mouth shape, jawline, proportions, and head size. " +
			"Preserve original skin texture, pores, and natural imperfections. " +
			"Preserve glasses EXACTLY (shape, size, position, reflections). " +
			"NO beautification, NO retouching, NO smoothing, NO face reconstruction, NO stylization. " +
			"Only natural micro-expressions and subtle eye movements are allowed.";

	// 부정 프롬프트 강화 (얼굴 변형, 광각 왜곡, 세로 영상 방지)
	private static final String NEGATIVE_PROMPT =
		"Ensure high quality and avoid the following: " +
			"changing identity, face swap, different person, morphing face, AI generated face, new face, " +
			"face reconstruction, face re-render, facial feature drift, landmark drift, changing face shape, " +
			"beautification, makeup changes, skin smoothing, plastic skin, de-aging, " +
			"wide-angle distortion, fisheye, lens warp, perspective distortion, stretched face, " +
			"inconsistent glasses, changing glasses size/position, " +
			"camera shake, handheld wobble, aggressive camera move, dynamic camera, " +
			"portrait orientation, vertical video, 4:3 aspect ratio, narrow frame, square video, " +
			"extreme close-up, headshot, face only, portrait crop, tight zoom-in, " +
			"distorted, blurry, grainy, low quality, pixelated, cartoon, anime, 3d render, " +
			"bad anatomy, deformed, disfigured, mutation, extra limbs, missing limbs, ghost hands, " +
			"audio, sound, speech, talking, voice, noise, breathing sound, " +
			"text, watermark, logo, signature, username, subtitles, caption.";

	private static final Personality DEFAULT_PERSONALITY = Personality.WARM;

	private final PoseRepository poseRepository;
	private final Random random = new Random();

	public VideoPromptDto buildPrompt(
		Avatar avatar, List<SurveyAnswer> surveyAnswers,
		Map<UUID, SurveyQuestion> questionMap, Map<UUID, SurveyOption> optionMap) {

		// Step 1: Q1 - AURA (분위기)
		String auraPrompt = findPromptByCategory(surveyAnswers, questionMap, optionMap, QuestionCategory.AURA);

		// Step 2: Q2 - MOVEMENT (움직임 스타일)
		String movementPrompt = findPromptByCategory(surveyAnswers, questionMap, optionMap, QuestionCategory.MOVEMENT);

		// Step 3: Q3 - SMILE (웃음 포인트)
		String smilePrompt = findPromptByCategory(surveyAnswers, questionMap, optionMap, QuestionCategory.SMILE);

		// Step 4: Q4 - GAZE (시선 깊이)
		String gazePrompt = findPromptByCategory(surveyAnswers, questionMap, optionMap, QuestionCategory.GAZE);

		// Step 5: Q8 - PERSONALITY (성격 키워드 → Aura 기반 동작 필터링에 사용)
		String personalityKeyword = findPromptByCategory(surveyAnswers, questionMap, optionMap, QuestionCategory.PERSONALITY);
		Personality personality = parsePersonality(personalityKeyword);

		// Step 6: Aura 기반 동작 선택 (Python과 동일한 로직)
		Pose actionPose = selectActionPoseByAura(extractAuraTag(auraPrompt), personality);
		String actionPosePrompt = actionPose.getPrompt();

		// Step 7: 최종 프롬프트 조립
		String fullPrompt = assemblePrompt(auraPrompt, movementPrompt, smilePrompt, gazePrompt, actionPosePrompt);

		return new VideoPromptDto(fullPrompt, null, actionPose.getName());
	}

	private String findPromptByCategory(List<SurveyAnswer> answers, Map<UUID, SurveyQuestion> questionMap,
										Map<UUID, SurveyOption> optionMap, QuestionCategory targetCategory) {
		return answers.stream()
			.filter(answer -> {
				SurveyQuestion question = questionMap.get(answer.getQuestionId());
				return question != null && question.getCategory() == targetCategory;
			})
			.findFirst()
			.map(answer -> {
				SurveyOption option = optionMap.get(answer.getOptionId());
				return option != null ? option.getPrompt() : "";
			})
			.orElse("");
	}

	private Personality parsePersonality(String keyword) {
		if (keyword == null || keyword.isBlank()) {
			return DEFAULT_PERSONALITY;
		}
		try {
			return Personality.valueOf(keyword.toUpperCase());
		} catch (IllegalArgumentException e) {
			return DEFAULT_PERSONALITY;
		}
	}

	// Aura 프롬프트에서 태그 추출 (warm/cool/playful/mature)
	private String extractAuraTag(String auraPrompt) {
		if (auraPrompt.toLowerCase().contains("warm")) return "warm";
		if (auraPrompt.toLowerCase().contains("cool")) return "cool";
		if (auraPrompt.toLowerCase().contains("playful")) return "playful";
		if (auraPrompt.toLowerCase().contains("mature")) return "mature";
		return "warm"; // 기본값
	}

	// Aura 기반 동작 선택 (Python 로직 이식)
	private Pose selectActionPoseByAura(String auraTag, Personality personality) {
		// Aura 태그를 Personality enum으로 매핑
		Personality auraPersonality = mapAuraToPersonality(auraTag);

		// 1차: Aura 기반 필터링
		List<Pose> candidatePoses = poseRepository.findAllByPersonalityAndPoseType(auraPersonality, PoseType.ACTION);

		// 2차: Personality 기반 필터링 (후보가 없으면)
		if (candidatePoses.isEmpty()) {
			candidatePoses = poseRepository.findAllByPersonalityAndPoseType(personality, PoseType.ACTION);
		}

		// 3차: 기본값 (WARM)
		if (candidatePoses.isEmpty()) {
			candidatePoses = poseRepository.findAllByPersonalityAndPoseType(DEFAULT_PERSONALITY, PoseType.ACTION);
		}

		if (candidatePoses.isEmpty()) {
			throw new IllegalStateException("No ACTION poses found for aura " + auraTag + " or personality " + personality);
		}

		return candidatePoses.get(random.nextInt(candidatePoses.size()));
	}

	// Aura 태그 → Personality enum 매핑
	private Personality mapAuraToPersonality(String auraTag) {
		switch (auraTag.toLowerCase()) {
			case "warm": return Personality.WARM;
			case "cool": return Personality.CALM; // cool → calm 매핑
			case "playful": return Personality.PLAYFUL;
			case "mature": return Personality.STRICT; // mature → strict 매핑
			default: return Personality.WARM;
		}
	}

	// 최종 프롬프트 조립 (Python 타임라인 반영)
	private String assemblePrompt(String auraPrompt, String movementPrompt, String smilePrompt,
								  String gazePrompt, String actionPosePrompt) {
		return "**Subject**: " + BASE_PROMPT + " " +
			"Shot with a **standard lens (35mm–50mm equivalent), NO wide-angle distortion** " +
			"to capture the full upper body in a **horizontal 16:9 cinematic frame**.\n\n" +

			"**Atmosphere & Lighting**: " + auraPrompt + "\n\n" +

			"**Character Vibe**: " + movementPrompt + " " + smilePrompt + " " + gazePrompt + "\n\n" +

			"**Sequence of Action**:\n" +

			// [0-1.5s] Framing Phase (얼굴 고정 + 줌아웃)
			"1. [0s-1.5s] (Transition / Framing Phase): " +
			"The video begins matching the input photo framing, then the camera " +
			"**smoothly pulls back (zoom-out) to a 16:9 Medium Shot (Waist-Up)** " +
			"to secure space for arm movement. " +
			"**CRITICAL: This zoom-out must NOT change the face in any way** — " +
			"lock facial geometry and landmarks (face shape, eye/nose/mouth positions, proportions, head size). " +
			"**No wide-angle distortion, no fisheye effect, no perspective warp, no face re-rendering.** " +
			"Only reveal more of the original scene around the subject so the full torso and both hands are visible. " +
			"**Ensure hands are not cut off.**\n\n" +

			// [1.5-4s] Standby Loop Phase (대기 루프)
			"2. [1.5s-4s] (Standby Loop Phase): " +
			"In the stable wide 16:9 Medium Shot, the subject performs a subtle natural standby loop " +
			"(gentle breathing, tiny eye movements, micro facial expressions). " +
			"The camera remains completely locked and stable. " +
			"**Best effort: make the pose at 4.0s visually match the pose at 1.5s for seamless looping " +
			"(if exact matching is not possible, keep the motion natural and minimal).** " +
			"**CRITICAL: Keep the original identity exactly the same.**\n\n" +

			// [4-8s] Action & Freeze Phase (액션 + 포즈 고정)
			"3. [4s-8s] (Action & Freeze Phase): " +
			"The subject performs the action: " + actionPosePrompt + ". " +
			"Once the final pose is fully formed, " +
			"**HOLD and LOCK this exact final pose until 8.0s** — " +
			"do not lower hands, do not reset posture, do not return to neutral. " +
			"The camera remains fixed with no additional movement.\n\n" +

			"**Negative Constraints**: " + NEGATIVE_PROMPT;
	}
}