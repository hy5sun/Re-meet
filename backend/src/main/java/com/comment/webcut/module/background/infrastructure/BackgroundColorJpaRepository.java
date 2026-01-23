package com.comment.webcut.module.background.infrastructure;

import com.comment.webcut.module.background.domain.BackgroundColor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface BackgroundColorJpaRepository extends JpaRepository<BackgroundColor, UUID> {
}
