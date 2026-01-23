package com.comment.webcut.module.shoot.infrastructure;

import com.comment.webcut.module.shoot.domain.ShootResult;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ShootResultJpaRepository extends JpaRepository<ShootResult, UUID> {
}
