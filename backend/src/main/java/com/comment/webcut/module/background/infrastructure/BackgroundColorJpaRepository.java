package com.comment.webcut.module.background.infrastructure;

import com.comment.webcut.module.background.domain.BackgroundColor;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BackgroundColorJpaRepository extends JpaRepository<BackgroundColor, UUID> {}
