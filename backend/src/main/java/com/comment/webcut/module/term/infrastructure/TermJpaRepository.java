package com.comment.webcut.module.term.infrastructure;

import com.comment.webcut.module.term.domain.Term;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TermJpaRepository extends JpaRepository<Term, UUID> {}
