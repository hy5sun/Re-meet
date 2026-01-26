package com.comment.webcut.module.shoot.infrastructure;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.shoot.domain.ShootResult;

public interface ShootResultJpaRepository extends JpaRepository<ShootResult, UUID> {}
