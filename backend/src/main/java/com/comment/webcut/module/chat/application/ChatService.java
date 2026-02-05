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
import com.comment.webcut.module.survey.infrastructure.SurveyAnswerRepository;
import com.comment.webcut.module.survey.infrastructure.SurveyOptionRepository;
import com.comment.webcut.module.survey.infrastructure.SurveyQuestionRepository;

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
	private final SurveyAnswerRepository surveyAnswerRepository;
	private final SurveyQuestionRepository surveyQuestionRepository;
	private final SurveyOptionRepository surveyOptionRepository;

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
		if (request.getPurpose() == MessagePurpose.START) {

			String systemPrompt = generatePersonaSystemPrompt(session.getAvatar());

			List<Map<String, Object>> messagesToSend = new ArrayList<>();
			messagesToSend.add(Map.of("role", "system", "content", (Object)systemPrompt));
			messagesToSend.add(Map.of("role", "user", "content",
				(Object)"(System: 사용자가 입장했습니다. 설정된 상황(First Message Convention)에 맞춰서 자연스럽게 첫 마디를 건네세요.)"));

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
			if (request.getContent() == null || request.getContent().trim().isEmpty()) {
				throw new BusinessException(ErrorCode.CHAT_CONTENT_EMPTY);
			}

			ChatMessage userMessage = ChatMessage.builder()
				.chatSession(session)
				.role(MessageRole.USER)
				.content(request.getContent())
				.build();
			chatMessageRepository.save(userMessage);

			String systemPrompt = generatePersonaSystemPrompt(session.getAvatar());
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
	private String generatePersonaSystemPrompt(Avatar avatar) {
		List<SurveyAnswer> answers = surveyAnswerRepository.findAllByAvatarId(avatar.getId());
		List<SurveyQuestion> questions = surveyQuestionRepository.findAllByCategoryIn(
			List.of(
				QuestionCategory.LANGUAGE_STYLE,
				QuestionCategory.DIALOGUE_STYLE,
				QuestionCategory.PERSONALITY,
				QuestionCategory.VERBAL_HABITS,
				QuestionCategory.USER_NICKNAME,
				QuestionCategory.SHARED_MEMORY));

		Map<UUID, SurveyQuestion> questionMap = questions.stream()
			.collect(Collectors.toMap(SurveyQuestion::getId, Function.identity()));

		List<SurveyOption> options = surveyOptionRepository.findAll();
		Map<UUID, SurveyOption> optionMap = options.stream()
			.collect(Collectors.toMap(SurveyOption::getId, Function.identity()));

		return chatPromptBuilder.buildSystemPrompt(avatar, answers, questionMap, optionMap);
	}
}
