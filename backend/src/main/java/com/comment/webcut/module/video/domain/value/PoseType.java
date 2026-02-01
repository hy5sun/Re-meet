package com.comment.webcut.module.video.domain.value;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum PoseType {

	// --- [기본 표정 & 제스처] ---
	FRONTAL_SMILE("frontalSmile", "정면 미소",
		"facing the camera directly and offering a warm, natural smile to engage the viewer"),

	WINK("wink", "윙크",
		"giving a playful wink with one eye while looking straight at the camera lens"),

	HAND_V_SIGN("handVSign", "손 브이(V)",
		"lifting one hand near the eye to make a cute V-sign gesture"),

	HEAD_TILT("headTilt", "가볍게 고개 기울이기",
		"tilting the head slightly to the side in a friendly and cute manner"),

	ARMS_CROSSED("armsCrossed", "팔짱 + 미소",
		"confidently crossing arms across the chest while maintaining a bright smile"),

	// --- [귀여운 애교 포즈] ---
	CHEEK_POKE("cheekPoke", "볼 찌르기",
		"poking one cheek with an index finger while slightly puffing out the cheeks cutely"),

	FISTS_UNDER_CHIN("fistsUnderChin", "주먹 쥐고 턱 밑 (꽃받침)",
		"placing two clenched fists or palms under the chin in a cute 'flower cup' pose"),

	FINGER_HEART("fingerHeart", "하트(손가락)",
		"crossing the thumb and index finger to make a small Korean finger heart gesture"),

	CHIN_REST("chinRest", "턱 괴고 정면 응시",
		"resting the chin on one hand and gazing deeply into the camera lens"),

	// --- [상호작용 & 컨셉 포즈] ---
	LOOK_SIDE_LAUGH("lookSideLaugh", "서로 마주보기 후 웃기",
		"turning the head slightly to the side as if looking at a friend, then turning back to the camera laughing"),

	HALF_HEART("halfHeart", "하트 합치기 (반쪽 하트)",
		"arching one arm over the head to make a large half-heart shape, waiting for a partner to complete it"),

	SHOULDER_LEAN("shoulderLean", "어깨 기대기",
		"leaning the head and body sideways as if resting comfortably on a friend's shoulder"),

	COVER_MOUTH_LAUGH("coverMouthLaugh", "입 가리고 웃기",
		"bringing one hand up to cover the mouth while laughing shyly"),

	// --- [분위기 & 표정 변화] ---
	FUNNY_FACE("funnyFace", "일부러 망가진 표정",
		"making a playful and silly face by scrunching the nose or opening eyes wide intentionally"),

	OPEN_MOUTH_SMILE("openMouthSmile", "살짝 입 벌린 웃음",
		"showing a candid, refreshing smile with the mouth slightly parted"),

	EYES_CLOSED_SMILE("eyesClosedSmile", "눈 감고 미소",
		"gently closing both eyes with a peaceful and happy smile"),

	CHIC_SMIRK("chicSmirk", "입만 웃기 (시크)",
		"looking at the camera with cool, sharp eyes while one corner of the mouth curls up in a chic smirk");

	private final String key;
	private final String description;
	private final String prompt;

	// 전체 리스트 캐싱 (수정 불가 리스트)
	private static final List<PoseType> VALUES = Collections.unmodifiableList(Arrays.asList(values()));

	/**
	 * 중복 없이 랜덤한 포즈 n개를 반환합니다.
	 *
	 * @param count 필요한 포즈 개수 (예: 2개)
	 * @return 중복되지 않는 PoseType 리스트
	 */
	public static List<PoseType> getDistinctRandom(int count) {
		// 1. 전체 리스트의 복사본을 만듭니다 (원본 보존)
		List<PoseType> shuffledList = new ArrayList<>(VALUES);

		// 2. 복사본을 무작위로 섞습니다 (Shuffle)
		Collections.shuffle(shuffledList);

		// 3. 앞에서부터 count 개수만큼 잘라서 반환합니다
		return shuffledList.subList(0, count);
	}
}
