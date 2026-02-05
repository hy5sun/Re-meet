package com.comment.webcut.module.video.application;

import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.UUID;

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

	private static final String BASE_PROMPT = "A high-quality, photorealistic video of the person in the input image. "
		+
		"Rendered in 4k resolution with lifelike skin texture and realistic details. " +
		"Shot with a Wide-Angle Lens to capture the full upper body.";

	private static final String NEGATIVE_PROMPT = "Ensure high quality and avoid the following: " +
		"extreme close-up, headshot, face only, portrait crop, tight zoom, " +
		"cropped view, cut off hands, actions out of frame, tight framing, restricted border, " +
		"covering eyes, hand blocking face, fingers over eyes, obscure vision, " +
		"distorted, morphing, blurry, grainy, low quality, pixelated, cartoon, anime, 3d render, " +
		"extra limbs, missing limbs, ghost hands, floating body parts, second person in frame, " +
		"distorted face, unnatural movements, robotic motion, sudden jumps, frozen posture, " +
		"bad anatomy, deformed, disfigured, mutation, " +
		"audio, sound, speech, talking, voice, noise, breathing sound, " +
		"text, watermark, logo, signature, username, subtitles, caption.";

	private static final Personality DEFAULT_PERSONALITY = Personality.WARM;

	private final PoseRepository poseRepository;
	private final Random random = new Random();

	public VideoPromptDto buildPrompt(
		Avatar avatar, List<SurveyAnswer> surveyAnswers,
		Map<UUID, SurveyQuestion> questionMap, Map<UUID, SurveyOption> optionMap) {
		// Step 1
		String auraPrompt = findPromptByCategory(surveyAnswers, questionMap, optionMap, QuestionCategory.AURA);

		// Step 2
		String personalityKeyword = findPromptByCategory(surveyAnswers, questionMap, optionMap,
			QuestionCategory.PERSONALITY);
		Personality personality = parsePersonality(personalityKeyword);

		// Step 3
		Pose idlePose = findIdlePose(personality);
		String idlePosePrompt = idlePose.getPrompt();

		// Step 4
		Pose actionPose = selectRandomActionPose(personality);
		String actionPosePrompt = actionPose.getPrompt();

		// Step 5
		String fullPrompt = assemblePrompt(auraPrompt, idlePosePrompt, actionPosePrompt);

		return new VideoPromptDto(fullPrompt, idlePose.getName(), actionPose.getName());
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

	private Pose findIdlePose(Personality personality) {
		return poseRepository.findByPersonalityAndPoseType(personality, PoseType.IDLE)
			.orElseGet(() -> poseRepository.findByPersonalityAndPoseType(DEFAULT_PERSONALITY, PoseType.IDLE)
				.orElseThrow(() -> new IllegalStateException(
					"Default IDLE pose for personality " + DEFAULT_PERSONALITY + " not found.")));
	}

	private Pose selectRandomActionPose(Personality personality) {
		List<Pose> actionPoses = poseRepository.findAllByPersonalityAndPoseType(personality, PoseType.ACTION);
		if (actionPoses.isEmpty()) {
			actionPoses = poseRepository.findAllByPersonalityAndPoseType(DEFAULT_PERSONALITY, PoseType.ACTION);
		}
		if (actionPoses.isEmpty()) {
			throw new IllegalStateException(
				"No ACTION poses found for personality " + personality + " or default " + DEFAULT_PERSONALITY);
		}
		return actionPoses.get(random.nextInt(actionPoses.size()));
	}

	private String assemblePrompt(String auraPrompt, String idlePosePrompt, String actionPosePrompt) {
		return "**Subject**: " + BASE_PROMPT + "\n" +
			"**Atmosphere & Lighting**: " + auraPrompt + "\n" +
			"**Sequence of Action**:\n" +
			"1. [0s-4s] (Waiting Phase & Zoom Out): The video starts with the input frame but the **camera smoothly pulls back (zooms out)** to reveal the subject's full upper body and surrounding space. The subject is "
			+ idlePosePrompt + " maintaining a natural loop.\n" +
			"2. [4s-8s] (Shooting Phase): In this widened frame, the subject fluidly transitions into "
			+ actionPosePrompt
			+ ". The expanded composition ensures hands and gestures are fully visible without being cut off.\n\n" +
			"**Negative Constraints**: " + NEGATIVE_PROMPT;
	}
}
