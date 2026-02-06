package com.comment.webcut.module.avatar.infrastructure;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Repository;

import com.comment.webcut.module.avatar.domain.SurveyAnswer;
import com.comment.webcut.module.avatar.domain.SurveyOption;
import com.comment.webcut.module.avatar.domain.SurveyQuestion;
import com.comment.webcut.module.avatar.domain.value.QuestionCategory;
import com.comment.webcut.module.avatar.domain.value.PromptType;
import com.comment.webcut.module.avatar.domain.value.QuestionCategory;
import com.comment.webcut.module.avatar.dto.response.QuestionAndAnswerDto;

import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class SurveyRepositoryImpl implements SurveyRepository {

	private final SurveyQuestionDslRepository surveyQuestionDslRepository;
	private final SurveyOptionDslRepository surveyOptionDslRepository;
	private final SurveyAnswerDslRepository surveyAnswerDslRepository;
	private final SurveyAnswerJpaRepository surveyAnswerJpaRepository;
	private final SurveyOptionJpaRepository surveyOptionJpaRepository;

	@Override
	public void saveAllAnswers(List<SurveyAnswer> answers) {
		surveyAnswerJpaRepository.saveAll(answers);
	}

	@Override
	public List<SurveyQuestion> findAllQuestionsById(List<UUID> questionIds) {
		return surveyQuestionDslRepository.findByIdInAndActiveTrueOrderBySortOrderAsc(questionIds);
	}

	@Override
	public List<SurveyOption> findAllOptionsById(List<UUID> optionIds) {
		return surveyOptionJpaRepository.findAllById(optionIds);
	}

	@Override
	public List<QuestionAndAnswerDto> findQuestionAndAnswerByAvatarId(UUID memberId, UUID avatarId) {
		return surveyAnswerDslRepository.findQuestionAndAnswerByAvatarId(memberId, avatarId);
	}

	@Override
	public List<SurveyQuestion> findAllActiveQuestions() {
		return surveyQuestionDslRepository.findAllActiveOrderBySortOrder();
	}

	@Override
	public List<SurveyOption> findAllOptionsByQuestionIds(List<UUID> questionIds) {
		return surveyOptionDslRepository.findByQuestionIdInOrderBySortOrder(questionIds);
	}

	@Override
	public List<SurveyAnswer> findAllAnswersByAvatarId(UUID memberId, UUID avatarId) {
		return surveyAnswerDslRepository.findAllAnswersByAvatarId(memberId, avatarId);
	}

	@Override
	public void delete(UUID memberId, UUID avatarId) {
		surveyAnswerDslRepository.delete(memberId, avatarId);
	}

	@Override
	public List<SurveyQuestion> findQuestionsByCategories(List<QuestionCategory> categories) {
		return surveyQuestionDslRepository.findByCategoryInOrderBySortOrderAsc(categories);
	}

	@Override
	public List<SurveyOption> findAllOptions() {
		return surveyOptionJpaRepository.findAll();
	}

	@Override
	public List<String> findPromptsByPromptType(UUID memberId, UUID avatarId, PromptType promptType) {
		return surveyAnswerDslRepository.findPromptsByPromptType(memberId, avatarId, promptType);
	}
}
