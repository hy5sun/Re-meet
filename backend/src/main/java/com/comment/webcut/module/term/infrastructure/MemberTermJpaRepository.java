package com.comment.webcut.module.term.infrastructure;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.comment.webcut.module.term.domain.MemberTerm;

public interface MemberTermJpaRepository extends JpaRepository<MemberTerm, UUID> {}
