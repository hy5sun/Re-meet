package com.comment.webcut.module.chat.application;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.comment.webcut.common.exception.BusinessException;
import com.comment.webcut.common.exception.value.ErrorCode;
import com.comment.webcut.module.avatar.domain.Avatar;
import com.comment.webcut.module.avatar.domain.SurveyAnswer;
import com.comment.webcut.module.avatar.domain.SurveyOption;
import com.comment.webcut.module.avatar.domain.SurveyQuestion;
import com.comment.webcut.module.avatar.domain.value.QuestionCategory;
import com.comment.webcut.module.avatar.infrastructure.AvatarRepository;
import com.comment.webcut.module.avatar.infrastructure.SurveyRepository;
import com.comment.webcut.module.chat.domain.ChatMessage;
import com.comment.webcut.module.chat.domain.ChatSession;
import com.comment.webcut.module.chat.domain.value.MessagePurpose;
import com.comment.webcut.module.chat.domain.value.MessageRole;
import com.comment.webcut.module.chat.dto.request.CreateChatSessionRequest;
import com.comment.webcut.module.chat.dto.request.SendMessageRequest;
import com.comment.webcut.module.chat.dto.response.ChatMessageResponse;
import com.comment.webcut.module.chat.dto.response.ChatSessionResponse;
import com.comment.webcut.module.chat.infrastructure.ChatMessageRepository;
import com.comment.webcut.module.chat.infrastructure.ChatSessionRepository;
import com.comment.webcut.module.chat.infrastructure.GptService;
import com.comment.webcut.module.member.domain.Member;
import com.comment.webcut.module.member.infrastructure.MemberRepository;

import lombok.RequiredArgsConstructor;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ChatService {

	private final ChatSessionRepository chatSessionRepository;
	private final ChatMessageRepository chatMessageRepository;
	private final AvatarRepository avatarRepository;
	private final MemberRepository memberRepository;

	// 설문 관련
	// 설문 관련
	private final SurveyRepository surveyRepository;

	// 프롬프트 빌더
	private final ChatPromptBuilder chatPromptBuilder;
	private final GptService gptService;

	// 채팅 세션 생성 또는 조회
	@Transactional
	public ChatSessionResponse createOrGetSession(UUID memberId, CreateChatSessionRequest request) {
		Member member = memberRepository.findById(memberId)
			.orElseThrow(() -> new BusinessException(ErrorCode.MEMBER_NOT_FOUND));

		Avatar avatar = avatarRepository.findById(request.avatarId())
			.orElseThrow(() -> new BusinessException(ErrorCode.AVATAR_NOT_FOUND));

		// 기존 세션 조회
		return chatSessionRepository.findTopByMemberAndAvatarOrderByCreatedAtDesc(member, avatar)
			.map(ChatSessionResponse::from)
			.orElseGet(() -> {
				ChatSession newSession = ChatSession.builder()
					.member(member)
					.avatar(avatar)
					.build();
				chatSessionRepository.save(newSession);
				return ChatSessionResponse.from(newSession);
			});
	}

	// 메시지 전송 및 AI 응답 처리
	@Transactional
	public ChatMessageResponse processMessage(UUID memberId, UUID sessionId, SendMessageRequest request) {
		Member member = memberRepository.findById(memberId)
			.orElseThrow(() -> new BusinessException(ErrorCode.MEMBER_NOT_FOUND));

		// 채팅 세션 조회
		ChatSession session = chatSessionRepository.findById(sessionId)
			.orElseThrow(() -> new BusinessException(ErrorCode.CHAT_SESSION_NOT_FOUND));

		if (!session.getMember().getId().equals(member.getId())) {
			throw new BusinessException(ErrorCode.CHAT_ACCESS_DENIED);
		}

		// =================================================================
		// purpose: START
		// =================================================================
		if (request.purpose() == MessagePurpose.START) {

			String systemPrompt = generatePersonaSystemPrompt(session.getAvatar(), member);

			List<Map<String, Object>> messagesToSend = new ArrayList<>();
			messagesToSend.add(Map.of("role", "system", "content", (Object)systemPrompt));

			// [HISTORY INJECTION]
			List<ChatMessage> history = chatMessageRepository.findAllByChatSessionIdOrderByCreatedAtAsc(sessionId);
			for (ChatMessage msg : history) {
				String role = (msg.getRole() == MessageRole.USER) ? "user" : "assistant";
				messagesToSend.add(Map.of("role", role, "content", (Object)msg.getContent()));
			}

			messagesToSend.add(Map.of("role", "user", "content",
				(Object)"(System: 사용자가 입장했습니다. **설정된 말투(Honorific/Casual)와 성격, 관계(Relation)**에 맞춰 자연스럽게 인사하세요. \n"
					+
					"**절대 '무엇을 도와드릴까요?' 같은 서비스 멘트는 하지 마세요.** 대신 안부를 묻거나 반가움을 표현하세요.)"));

			String aiFirstMessage = gptService.callGpt(messagesToSend);

			ChatMessage aiMessage = ChatMessage.builder()
				.chatSession(session)
				.role(MessageRole.ASSISTANT)
				.content(aiFirstMessage)
				.build();
			chatMessageRepository.save(aiMessage);

			return ChatMessageResponse.from(aiMessage);
		}

		// =================================================================
		// purpose: TALK
		// =================================================================
		else {
			if (request.content() == null || request.content().trim().isEmpty()) {
				throw new BusinessException(ErrorCode.CHAT_CONTENT_EMPTY);
			}

			ChatMessage userMessage = ChatMessage.builder()
				.chatSession(session)
				.role(MessageRole.USER)
				.content(request.content())
				.build();
			chatMessageRepository.save(userMessage);

			String systemPrompt = generatePersonaSystemPrompt(session.getAvatar(), member);
			List<ChatMessage> history = chatMessageRepository.findAllByChatSessionIdOrderByCreatedAtAsc(sessionId);

			List<Map<String, Object>> messagesToSend = new ArrayList<>();

			messagesToSend.add(Map.of("role", "system", "content", (Object)systemPrompt));

			for (ChatMessage msg : history) {
				String role = (msg.getRole() == MessageRole.USER) ? "user" : "assistant";
				messagesToSend.add(Map.of("role", role, "content", (Object)msg.getContent()));
			}

			String aiResponseText = gptService.callGpt(messagesToSend);

			ChatMessage aiMessage = ChatMessage.builder()
				.chatSession(session)
				.role(MessageRole.ASSISTANT)
				.content(aiResponseText)
				.build();
			chatMessageRepository.save(aiMessage);

			return ChatMessageResponse.from(aiMessage);
		}
	}

	// 프롬프트 생성
	private String generatePersonaSystemPrompt(Avatar avatar, Member currentMember) {
		List<SurveyAnswer> answers = surveyRepository.findAllAnswersByAvatarId(avatar.getMemberId(), avatar.getId());
		List<SurveyQuestion> questions = surveyRepository.findQuestionsByCategories(
			List.of(
				QuestionCategory.LANGUAGE_STYLE,
				QuestionCategory.DIALOGUE_STYLE,
				QuestionCategory.PERSONALITY,
				QuestionCategory.VERBAL_HABITS,
				QuestionCategory.USER_NICKNAME,
				QuestionCategory.SHARED_MEMORY,
				QuestionCategory.SPEECH_EXAMPLES,
				QuestionCategory.CATCHPHRASE));

		Map<UUID, SurveyQuestion> questionMap = questions.stream()
			.collect(Collectors.toMap(SurveyQuestion::getId, Function.identity()));

		List<SurveyOption> options = surveyRepository.findAllOptions();
		Map<UUID, SurveyOption> optionMap = options.stream()
			.collect(Collectors.toMap(SurveyOption::getId, Function.identity()));

		return chatPromptBuilder.buildSystemPrompt(avatar, currentMember.getId(), currentMember.getNickname(), answers,
			questionMap, optionMap);
	}
}
