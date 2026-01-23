package com.comment.webcut.module.term.infrastructure;

import com.comment.webcut.module.term.domain.Term;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface TermJpaRepository extends JpaRepository<Term, UUID> {
}
