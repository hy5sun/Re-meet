package com.comment.webcut.module.survey.infrastructure;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.avatar.domain.SurveyOption;

// 2. SurveyOptionRepository
public interface SurveyOptionRepository extends JpaRepository<SurveyOption, UUID> {
	// 모든 옵션을 가져오거나, 필요한 메서드 추가
}
