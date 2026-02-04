package com.comment.webcut.module.survey.infrastructure;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.avatar.domain.SurveyAnswer;

public interface SurveyAnswerRepository extends JpaRepository<SurveyAnswer, UUID> {
	List<SurveyAnswer> findAllByAvatarId(UUID avatarId);
}
