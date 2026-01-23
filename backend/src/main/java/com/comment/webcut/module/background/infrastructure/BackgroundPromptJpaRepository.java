package com.comment.webcut.module.background.infrastructure;

import com.comment.webcut.module.background.domain.BackgroundPrompt;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface BackgroundPromptJpaRepository extends JpaRepository<BackgroundPrompt, UUID> {
}
