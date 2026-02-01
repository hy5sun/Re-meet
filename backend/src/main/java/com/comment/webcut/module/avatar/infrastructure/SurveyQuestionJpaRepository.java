package com.comment.webcut.module.avatar.infrastructure;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.avatar.domain.SurveyQuestion;

public interface SurveyQuestionJpaRepository extends JpaRepository<SurveyQuestion, UUID> {}
