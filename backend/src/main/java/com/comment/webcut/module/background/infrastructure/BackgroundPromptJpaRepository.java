package com.comment.webcut.module.background.infrastructure;

import com.comment.webcut.module.background.domain.BackgroundPrompt;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BackgroundPromptJpaRepository extends JpaRepository<BackgroundPrompt, UUID> {}
