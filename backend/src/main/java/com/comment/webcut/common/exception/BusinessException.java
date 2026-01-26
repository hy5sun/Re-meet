package com.comment.webcut.common.exception;

import com.comment.webcut.common.exception.value.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public class BusinessException extends RuntimeException {
  private final ErrorCode errorCode;
}
