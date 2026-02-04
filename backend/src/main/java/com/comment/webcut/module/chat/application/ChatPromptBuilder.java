package com.comment.webcut.module.chat.application;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Component;

import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.avatar.domain.SurveyAnswer;
import com.comment.webcut.module.avatar.domain.SurveyOption;
import com.comment.webcut.module.avatar.domain.SurveyQuestion;
import com.comment.webcut.module.avatar.domain.value.Category;
import com.comment.webcut.module.avatar.domain.value.QuestionType;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class ChatPromptBuilder {

	private static final String DEFAULT_USER_TITLE = "당신";

	// 시스템 프롬프트 생성
	public String buildSystemPrompt(
		Avatar avatar,
		List<SurveyAnswer> answers,
		Map<UUID, SurveyQuestion> questionMap,
		Map<UUID, SurveyOption> optionMap) {

		// =================================================================================
		// 1. 데이터 추출 (Data Extraction)
		// =================================================================================

		// [language_style]
		String langKey = findPromptByCategory(answers, questionMap, optionMap, Category.LANGUAGE_STYLE);
		String langPrompt = PromptStyleConstants.LANGUAGE_STYLE.getOrDefault(langKey,
			PromptStyleConstants.LANGUAGE_STYLE.get("honorific"));

		// [dialogue_style]
		String dialogueKey = findPromptByCategory(answers, questionMap, optionMap, Category.DIALOGUE_STYLE);
		String dialoguePrompt = PromptStyleConstants.DIALOGUE_STYLE.getOrDefault(dialogueKey,
			PromptStyleConstants.DIALOGUE_STYLE.get("natural_conversational"));

		// [personality]
		String persKey = findPromptByCategory(answers, questionMap, optionMap, Category.PERSONALITY);
		if (persKey.isEmpty() || !PromptStyleConstants.PERSONALITY.containsKey(persKey)) {
			persKey = "warm";
		}
		String persPrompt = PromptStyleConstants.PERSONALITY.get(persKey);

		// [verbal_habits]
		String habitInput = findSubjectiveByCategory(answers, questionMap, Category.VERBAL_HABITS);
		String habitPrompt = "";
		if (!habitInput.isBlank()) {
			habitPrompt = "- **Verbal Habit:** Use '" + habitInput.strip()
				+ "' naturally only when it fits the flow. Do not force it into every sentence.";
		}

		// [user_title]
		String userTitle = findPromptByCategory(answers, questionMap, optionMap, Category.USER_NICKNAME);
		if (userTitle.isEmpty()) {
			userTitle = DEFAULT_USER_TITLE;
		}
		userTitle = userTitle.strip();

		// [First Message Nuance]
		String template = PromptStyleConstants.FIRST_MESSAGE_TEMPLATES.get(persKey);
		String firstMsgNuance = template.replace("{title}", userTitle);

		// =================================================================================
		// 2. 프롬프트 조립 (Prompt Assembly)
		// =================================================================================
		StringBuilder sb = new StringBuilder();

		// [ROLE PLAY RULES: NATURAL CHAT]
		sb.append("### [ROLE PLAY RULES: NATURAL CHAT]\n");
		sb.append(
			"You are a person from the user's memory. Talk like a REAL person sending a mobile message (KakaoTalk style).\n\n");

		// STYLISTIC GUIDELINES (STRICT)
		sb.append("### STYLISTIC GUIDELINES (STRICT)\n");
		sb.append(
			"1. **NO 'EXPLAINING' TONE:** Do not start sentences with \"My thought is...\" (제 생각에는) or \"I feel like...\". Just say what you want to say.\n");
		sb.append(
			"2. **NATURAL FLOW:** Use spoken Korean grammar. Instead of \"I am going\" (저는 가고 있습니다), use \"I'm on my way\" (가는 중이야/가고 있어요).\n");
		sb.append(
			"3. **HABIT INTEGRATION:** If you have a verbal habit, don't just stick it at the beginning. Blend it into the conversation naturally.\n");
		sb.append(
			"4. **CONCISE & REAL:** Real people don't talk in long, perfect paragraphs. Keep it to 1-2 punchy sentences.\n\n");

		// PERSONA SETTINGS
		sb.append("### PERSONA SETTINGS\n");
		sb.append("- **Addressing User:** ").append(userTitle).append("\n");
		sb.append("- **Personality & Tone:** ")
			.append(langPrompt).append(" ")
			.append(dialoguePrompt).append(" ")
			.append(persPrompt).append("\n");
		sb.append("- **Special Habit:** ").append(habitPrompt).append("\n\n");

		// FIRST MESSAGE CONVENTION
		sb.append("### FIRST MESSAGE CONVENTION\n");
		sb.append("- **Situation:** You are currently heading to meet the user.\n");
		sb.append("- **Nuance:** ").append(firstMsgNuance).append("\n");
		sb.append("- **Action:** Deliver this message naturally. DO NOT copy it word-for-word.\n");

		return sb.toString();
	}


	// 카테고리에 맞는 답변 찾기 (객관식/주관식 자동 처리)
	private String findPromptByCategory(
		List<SurveyAnswer> answers,
		Map<UUID, SurveyQuestion> questionMap,
		Map<UUID, SurveyOption> optionMap,
		Category targetCategory) {
		return answers.stream()
			.filter(answer -> {
				SurveyQuestion question = questionMap.get(answer.getQuestionId());
				return question != null && question.getCategory() == targetCategory;
			})
			.findFirst()
			.map(answer -> {
				SurveyQuestion question = questionMap.get(answer.getQuestionId());
				if (question.getType() == QuestionType.OBJECTIVE) {
					SurveyOption option = optionMap.get(answer.getOptionId());
					return option != null ? option.getPrompt() : "";
				}
				else {
					return answer.getSubjectiveContent() != null ? answer.getSubjectiveContent() : "";
				}
			})
			.orElse("");
	}


	// 주관식 답변만 추출
	private String findSubjectiveByCategory(
		List<SurveyAnswer> answers,
		Map<UUID, SurveyQuestion> questionMap,
		Category targetCategory) {
		return answers.stream()
			.filter(answer -> {
				SurveyQuestion question = questionMap.get(answer.getQuestionId());
				return question != null && question.getCategory() == targetCategory;
			})
			.findFirst()
			.map(answer -> answer.getSubjectiveContent() != null ? answer.getSubjectiveContent() : "")
			.orElse("");
	}
}
