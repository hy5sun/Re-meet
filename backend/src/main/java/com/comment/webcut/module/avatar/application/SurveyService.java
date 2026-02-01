package com.comment.webcut.module.avatar.application;

import static com.comment.webcut.common.exception.value.ErrorCode.*;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.module.avatar.domain.SurveyAnswer;
import com.comment.webcut.module.avatar.domain.SurveyOption;
import com.comment.webcut.module.avatar.domain.SurveyQuestion;
import com.comment.webcut.module.avatar.dto.request.AnswerRequest;
import com.comment.webcut.module.avatar.dto.response.OptionDto;
import com.comment.webcut.module.avatar.dto.response.QuestionAndAnswerDto;
import com.comment.webcut.module.avatar.dto.response.QuestionListResponse;
import com.comment.webcut.module.avatar.infrastructure.SurveyRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SurveyService {

	private final SurveyRepository surveyRepository;

	/**
	 * 아바타에 대한 설문 답변을 저장합니다.
	 *
	 * @param memberId 회원 ID
	 * @param avatarId 아바타 ID
	 * @param requests 사용자의 설문 답변 DTO
	 */
	@Transactional
	public void saveSurveyAnswer(UUID memberId, UUID avatarId, List<AnswerRequest> requests) {
		List<UUID> questionIds = requests.stream()
			.map(AnswerRequest::questionId)
			.toList();

		List<UUID> optionIds = requests.stream()
			.map(AnswerRequest::optionId)
			.filter(Objects::nonNull)
			.toList();

		Map<UUID, SurveyQuestion> questionMap = surveyRepository.findAllQuestionsById(questionIds)
			.stream()
			.collect(Collectors.toMap(SurveyQuestion::getId, Function.identity()));

		Map<UUID, SurveyOption> optionMap = optionIds.isEmpty()
			? Map.of()
			: surveyRepository.findAllOptionsById(optionIds)
				.stream()
				.collect(Collectors.toMap(SurveyOption::getId, Function.identity()));

		List<SurveyAnswer> answers = requests.stream()
			.map(request -> {
				SurveyQuestion question = questionMap.get(request.questionId());

				if (request.optionId() != null && !optionMap.containsKey(request.optionId())) {
					throw new BusinessException(OPTION_NOT_FOUND);
				}

				if (question == null) {
					throw new BusinessException(QUESTION_NOT_FOUND);
				}

				SurveyAnswer answer = SurveyAnswer.builder()
					.memberId(memberId)
					.avatarId(avatarId)
					.questionId(request.questionId())
					.optionId(request.optionId())
					.subjectiveContent(request.subjectiveContent())
					.build();

				answer.validateAnswer(question.getType());

				return answer;
			})
			.toList();

		surveyRepository.saveAllAnswers(answers);
	}

	/**
	 * 아바타에 대한 설문 질문과 답변을 조회합니다.
	 *
	 * @param memberId 회원 ID
	 * @param avatarId 아바타 ID
	 * @return 설문 질문과 답변 DTO
	 */
	public List<QuestionAndAnswerDto> getSurveyAnswer(UUID memberId, UUID avatarId) {
		return surveyRepository.findQuestionAndAnswerByAvatarId(memberId, avatarId);
	}

	public QuestionListResponse getSurveyQuestionAndOptions() {
		List<SurveyQuestion> questions = surveyRepository.findAllActiveQuestions();

		List<UUID> questionIds = questions.stream()
			.map(SurveyQuestion::getId)
			.toList();

		Map<UUID, List<OptionDto>> optionsByQuestionId = surveyRepository.findAllOptionsByQuestionIds(questionIds)
			.stream()
			.collect(Collectors.groupingBy(
				SurveyOption::getQuestionId,
				Collectors.mapping(OptionDto::from, Collectors.toList())));

		List<QuestionListResponse.QuestionDto> questionDtos = questions.stream()
			.map(question -> QuestionListResponse.QuestionDto.from(question,
				optionsByQuestionId.getOrDefault(question.getId(), List.of())))
			.toList();

		return QuestionListResponse.from(questionDtos);
	}

	/**
	 * 아바타에 대한 설문을 삭제합니다.
	 *
	 * @param memberId 회원 ID
	 * @param avatarId 아바타 ID
	 */
	@Transactional
	public void deleteSurveyAnswer(UUID memberId, UUID avatarId) {
		surveyRepository.delete(memberId, avatarId);
	}
}
