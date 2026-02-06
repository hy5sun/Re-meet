package com.comment.webcut.module.avatar.infrastructure;

import java.util.List;
import java.util.UUID;

import com.comment.webcut.module.avatar.domain.SurveyAnswer;
import com.comment.webcut.module.avatar.domain.SurveyOption;
import com.comment.webcut.module.avatar.domain.SurveyQuestion;
import com.comment.webcut.module.avatar.domain.value.QuestionCategory;
import com.comment.webcut.module.avatar.domain.value.PromptType;
import com.comment.webcut.module.avatar.domain.value.QuestionCategory;
import com.comment.webcut.module.avatar.dto.response.QuestionAndAnswerDto;

public interface SurveyRepository {

	void saveAllAnswers(List<SurveyAnswer> answers);

	List<SurveyQuestion> findAllQuestionsById(List<UUID> questionIds);

	List<SurveyOption> findAllOptionsById(List<UUID> optionIds);

	List<QuestionAndAnswerDto> findQuestionAndAnswerByAvatarId(UUID memberId, UUID avatarId);

	List<SurveyQuestion> findAllActiveQuestions();

	List<SurveyOption> findAllOptionsByQuestionIds(List<UUID> questionIds);

	List<SurveyAnswer> findAllAnswersByAvatarId(UUID memberId, UUID avatarId);

	List<SurveyQuestion> findQuestionsByCategories(List<QuestionCategory> categories);

	List<SurveyOption> findAllOptions();

	void delete(UUID memberId, UUID avatarId);

	List<String> findPromptsByPromptType(UUID memberId, UUID avatarId, PromptType promptType);
}
