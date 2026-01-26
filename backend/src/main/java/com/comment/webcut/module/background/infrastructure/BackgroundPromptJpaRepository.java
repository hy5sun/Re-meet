package com.comment.webcut.module.background.infrastructure;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.background.domain.BackgroundPrompt;

public interface BackgroundPromptJpaRepository extends JpaRepository<BackgroundPrompt, UUID> {}
