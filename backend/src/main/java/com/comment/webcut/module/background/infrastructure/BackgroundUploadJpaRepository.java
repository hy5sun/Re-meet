package com.comment.webcut.module.background.infrastructure;

import com.comment.webcut.module.background.domain.BackgroundUpload;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BackgroundUploadJpaRepository extends JpaRepository<BackgroundUpload, UUID> {}
