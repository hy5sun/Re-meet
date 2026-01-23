package com.comment.webcut.common.web.response;

import static org.springframework.http.HttpStatus.CREATED;
import static org.springframework.http.HttpStatus.OK;

import java.util.Map;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class Response<T> {
  private int status;
  private String message;
  private T data;

  public static <T> Response<T> ok(String message, T data) {
    return new Response<>(OK.value(), message, data);
  }

  public static Response<Map<String, Object>> ok(String message) {
    return new Response<>(OK.value(), message, Map.of());
  }

  public static <T> Response<T> create(String message, T data) {
    return new Response<>(CREATED.value(), message, data);
  }

  public static Response<Map<String, Object>> create(String message) {
    return new Response<>(CREATED.value(), message, Map.of());
  }
}
