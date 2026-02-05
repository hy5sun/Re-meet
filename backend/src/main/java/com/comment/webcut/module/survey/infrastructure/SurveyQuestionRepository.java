package com.comment.webcut.module.survey.infrastructure;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.avatar.domain.SurveyQuestion;
import com.comment.webcut.module.avatar.domain.value.QuestionCategory;

// 1. SurveyQuestionRepository
public interface SurveyQuestionRepository extends JpaRepository<SurveyQuestion, UUID> {
	List<SurveyQuestion> findAllByCategoryIn(List<QuestionCategory> categories);
}
