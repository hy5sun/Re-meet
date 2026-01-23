package com.comment.webcut.module.term.infrastructure;

import com.comment.webcut.module.term.domain.MemberTerm;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface MemberTermJpaRepository extends JpaRepository<MemberTerm, UUID> {
}
