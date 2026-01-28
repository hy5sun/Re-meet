// src/constants/surveyData.ts

export interface Question {
  id: number;
  subStep: number;
  type: "SINGLE" | "TEXT";
  title: string;
  isRequired: boolean;
  placeholder?: string;
  options?: {
    optionId: number;
    label: string;
    hasEtc: boolean;
  }[];
}

export const SURVEY_QUESTIONS: Question[] = [
  // [PAGE 1] 외형/성격
  {
    id: 101, subStep: 1, type: "SINGLE", title: "Q1. 평소 표정 변화가 많은 편인가요?", isRequired: true,
    options: [
      { optionId: 1, label: "변화가 거의 없음", hasEtc: false },
      { optionId: 2, label: "웃을 때만 표정이 확실하게 변함", hasEtc: false },
      { optionId: 3, label: "감정이 얼굴에 바로 드러남", hasEtc: false },
      { optionId: 99, label: "기타", hasEtc: true },
    ]
  },
  {
    id: 102, subStep: 1, type: "SINGLE", title: "Q2. 평소 행동이나 움직임의 속도는 어떤가요?", isRequired: true,
    options: [
      { optionId: 10, label: "느리고 여유로운 편", hasEtc: false },
      { optionId: 11, label: "보통 사람들의 일반적인 속도", hasEtc: false },
      { optionId: 12, label: "성격이 급하고 동작이 빠른 편", hasEtc: false },
    ]
  },
  {
    id: 103, subStep: 1, type: "SINGLE", title: "Q3. 웃을 때 자주 보이는 특징은 무엇인가요?", isRequired: true,
    options: [
      { optionId: 20, label: "소리없이 입꼬리만 올라가는 미소", hasEtc: false },
      { optionId: 21, label: "손으로 입을 가리고 웃음", hasEtc: false },
      { optionId: 22, label: "고개를 젖히거나 숙이며 크게 웃음", hasEtc: false },
      { optionId: 99, label: "기타", hasEtc: true },
    ]
  },

  // [PAGE 2] 언어/반응
  {
    id: 201, subStep: 2, type: "SINGLE", title: "Q4. 낯선 장소에서의 예상 반응은?", isRequired: true,
    options: [
      { optionId: 30, label: "주변을 관찰하며 표정변화가 적음", hasEtc: false },
      { optionId: 31, label: "약간 굳지만 기본적인 미소 유지", hasEtc: false },
      { optionId: 32, label: "호기심이 생겨 표정과 움직임이 커짐", hasEtc: false },
      { optionId: 99, label: "기타", hasEtc: true },
    ]
  },
  {
    id: 202, subStep: 2, type: "SINGLE", title: "Q5. 기본 언어 스타일을 선택해주세요", isRequired: true,
    options: [
      { optionId: 40, label: "존댓말", hasEtc: false },
      { optionId: 41, label: "반말", hasEtc: false },
    ]
  },
  {
    id: 203, subStep: 2, type: "SINGLE", title: "Q6. 평소 말하는 속도는 어떤가요?", isRequired: true,
    options: [
      { optionId: 50, label: "말이 빠르고 급한 편", hasEtc: false },
      { optionId: 51, label: "또박또박하고 적당한 속도", hasEtc: false },
      { optionId: 52, label: "말이 느리고 뜸을 들이는 편", hasEtc: false },
    ]
  },

  // [PAGE 3] 대화 스타일
  {
    id: 301, subStep: 3, type: "SINGLE", title: "Q7. 대화 스타일은 어떠한 편인가요?", isRequired: true,
    options: [
      { optionId: 60, label: "설명하듯 또박또박", hasEtc: false },
      { optionId: 61, label: "대화하듯 자연스럽게", hasEtc: false },
      { optionId: 99, label: "기타", hasEtc: true },
    ]
  },
  {
    id: 302, subStep: 3, type: "TEXT", title: "Q8. 자주 사용하는 말버릇이나 추임새가 있나요?", isRequired: false 
  },
  {
    id: 303, subStep: 3, type: "TEXT", title: "Q9. 듣고 싶은 말, 문구가 있나요?", isRequired: false 
  },
];