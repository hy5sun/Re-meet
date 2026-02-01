-- --------------------------------------------------------
-- 1. 영상 생성 섹션 (Video Generation) - 카테고리: VIDEO
-- --------------------------------------------------------

-- Q1. 분위기 (Aura)
INSERT INTO survey_questions (id, title, type, sort_order, category, active, required, created_at, updated_at)
VALUES (X'8d010054578d4e9cba53a018ad06c5be', 'AI 동반자의 전체적인 분위기(Aura)는?', 'OBJECTIVE', 1, 'VIDEO', true, true, NOW(), NOW());

-- Options for Q1 (Prefix: 8d010054578d4e9cba53a018ad06 + Suffix)
INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'8d010054578d4e9cba53a018ad060101', X'8d010054578d4e9cba53a018ad06c5be', '다정하고 온화한 타입', 'A warm...', 1, NOW(), NOW()),
                                                                                                      (X'8d010054578d4e9cba53a018ad060102', X'8d010054578d4e9cba53a018ad06c5be', '차갑고 세련된 타입', 'Cool...', 2, NOW(), NOW()),
                                                                                                      (X'8d010054578d4e9cba53a018ad060103', X'8d010054578d4e9cba53a018ad06c5be', '장난스럽고 활기찬 타입', 'Playful...', 3, NOW(), NOW()),
                                                                                                      (X'8d010054578d4e9cba53a018ad060104', X'8d010054578d4e9cba53a018ad06c5be', '성숙하고 무게감 있는 타입', 'Mature...', 4, NOW(), NOW());

-- Q2. 움직임 (Movement)
INSERT INTO survey_questions (id, title, type, sort_order, category, active, required, created_at, updated_at)
VALUES (X'a8f45d18d7ca46c9bfeceba75e566dcb', '대화할 때 움직임의 스타일은?', 'OBJECTIVE', 2, 'VIDEO', true, true, NOW(), NOW());

-- Options for Q2 (Prefix: a8f45d18d7ca46c9bfeceba75e56 + Suffix)
INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'a8f45d18d7ca46c9bfeceba75e560201', X'a8f45d18d7ca46c9bfeceba75e566dcb', '차분하게 고정된 자세', 'Static...', 1, NOW(), NOW()),
                                                                                                      (X'a8f45d18d7ca46c9bfeceba75e560202', X'a8f45d18d7ca46c9bfeceba75e566dcb', '크고 시원한 제스처', 'Wide...', 2, NOW(), NOW()),
                                                                                                      (X'a8f45d18d7ca46c9bfeceba75e560203', X'a8f45d18d7ca46c9bfeceba75e566dcb', '활기차고 리듬감 있는 동작', 'Bouncing...', 3, NOW(), NOW());

-- Q3. 매력 포인트 (Smile Point)
INSERT INTO survey_questions (id, title, type, sort_order, category, active, required, created_at, updated_at)
VALUES (X'870ab6fbd3374ba8bbada92ab9d92add', '웃을 때 가장 매력적인 포인트는?', 'OBJECTIVE', 3, 'VIDEO', true, true, NOW(), NOW());

-- Options for Q3 (Prefix: 870ab6fbd3374ba8bbada92ab9d9 + Suffix)
INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'870ab6fbd3374ba8bbada92ab9d90301', X'870ab6fbd3374ba8bbada92ab9d92add', '휘어지는 눈매', 'Smiling...', 1, NOW(), NOW()),
                                                                                                      (X'870ab6fbd3374ba8bbada92ab9d90302', X'870ab6fbd3374ba8bbada92ab9d92add', '살짝 올라가는 입꼬리', 'Slight...', 2, NOW(), NOW()),
                                                                                                      (X'870ab6fbd3374ba8bbada92ab9d90303', X'870ab6fbd3374ba8bbada92ab9d92add', '수줍게 붉어지는 볼', 'Blushing...', 3, NOW(), NOW()),
                                                                                                      (X'870ab6fbd3374ba8bbada92ab9d90304', X'870ab6fbd3374ba8bbada92ab9d92add', '들썩이는 눈썹', 'Raised...', 4, NOW(), NOW());

-- Q4. 시선 처리 (Gaze)
INSERT INTO survey_questions (id, title, type, sort_order, category, active, required, created_at, updated_at)
VALUES (X'647b3687295547fdac0436bb1880e9c7', '카메라(나)를 바라보는 시선의 깊이는?', 'OBJECTIVE', 4, 'VIDEO', true, true, NOW(), NOW());

-- Options for Q4 (Prefix: 647b3687295547fdac0436bb1880 + Suffix)
INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'647b3687295547fdac0436bb18800401', X'647b3687295547fdac0436bb1880e9c7', '깊고 진한 아이컨택', 'Tight...', 1, NOW(), NOW()),
                                                                                                      (X'647b3687295547fdac0436bb18800402', X'647b3687295547fdac0436bb1880e9c7', '편안하고 자연스러운 시선', 'Medium...', 2, NOW(), NOW()),
                                                                                                      (X'647b3687295547fdac0436bb18800403', X'647b3687295547fdac0436bb1880e9c7', '반짝이고 호기심 어린 시선', 'Catch...', 3, NOW(), NOW());

-- --------------------------------------------------------
-- 2. 음성/챗봇 섹션
-- --------------------------------------------------------

-- Q5. 기본 언어 스타일
INSERT INTO survey_questions (id, title, type, sort_order, category, active, required, created_at, updated_at)
VALUES (X'20c31b56bf674d9b803b9eecf172f153', '기본 언어 스타일을 선택해주세요', 'OBJECTIVE', 5, 'SPEECH', true, true, NOW(), NOW());

-- Options for Q5 (Prefix: 20c31b56bf674d9b803b9eecf172 + Suffix)
INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'20c31b56bf674d9b803b9eecf1720501', X'20c31b56bf674d9b803b9eecf172f153', '존댓말', '{...}', 1, NOW(), NOW()),
                                                                                                      (X'20c31b56bf674d9b803b9eecf1720502', X'20c31b56bf674d9b803b9eecf172f153', '반말', '{...}', 2, NOW(), NOW());

-- Q6. 말하는 속도
INSERT INTO survey_questions (id, title, type, sort_order, category, active, required, created_at, updated_at)
VALUES (X'021899823aee4313b80e51602bb63d36', '평소 말하는 속도는 어떤가요?', 'OBJECTIVE', 6, 'SPEECH', true, true, NOW(), NOW());

-- Options for Q6 (Prefix: 021899823aee4313b80e51602bb6 + Suffix)
INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'021899823aee4313b80e51602bb60601', X'021899823aee4313b80e51602bb63d36', '말이 빠르고 급한 편', '{...}', 1, NOW(), NOW()),
                                                                                                      (X'021899823aee4313b80e51602bb60602', X'021899823aee4313b80e51602bb63d36', '적당한 속도', '{...}', 2, NOW(), NOW()),
                                                                                                      (X'021899823aee4313b80e51602bb60603', X'021899823aee4313b80e51602bb63d36', '말이 느린 편', '{...}', 3, NOW(), NOW());

-- Q7. 대화 스타일
INSERT INTO survey_questions (id, title, type, sort_order, category, active, required, created_at, updated_at)
VALUES (X'b8508704bb34431fb63939b6614aef8d', '대화 스타일은 어떠한 편인가요?', 'OBJECTIVE', 7, 'SPEECH', true, true, NOW(), NOW());

-- Options for Q7 (Prefix: b8508704bb34431fb63939b6614a + Suffix)
INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'b8508704bb34431fb63939b6614a0701', X'b8508704bb34431fb63939b6614aef8d', '설명하듯 또박또박 말하는 스타일', '{...}', 1, NOW(), NOW()),
                                                                                                      (X'b8508704bb34431fb63939b6614a0702', X'b8508704bb34431fb63939b6614aef8d', '자연스럽고 편안하게 이어가는 스타일', '{...}', 2, NOW(), NOW()),
                                                                                                      (X'b8508704bb34431fb63939b6614a0703', X'b8508704bb34431fb63939b6614aef8d', '친화력이 강하게 느껴지는 스타일', '{...}', 3, NOW(), NOW()),
                                                                                                      (X'b8508704bb34431fb63939b6614a0704', X'b8508704bb34431fb63939b6614aef8d', '조용하며 부드러운 스타일', '{...}', 4, NOW(), NOW());

-- Q8. 성격 키워드
INSERT INTO survey_questions (id, title, type, sort_order, category, active, required, created_at, updated_at)
VALUES (X'7b377c4c44644123b399a8fc896d896b', '평소 성격에 가장 가까운 키워드를 선택해주세요', 'OBJECTIVE', 8, 'SPEECH', true, true, NOW(), NOW());

-- Options for Q8 (Prefix: 7b377c4c44644123b399a8fc896d + Suffix)
INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'7b377c4c44644123b399a8fc896d0801', X'7b377c4c44644123b399a8fc896d896b', 'calm (차분한)', 'calm', 1, NOW(), NOW()),
                                                                                                      (X'7b377c4c44644123b399a8fc896d0802', X'7b377c4c44644123b399a8fc896d896b', 'warm (따뜻한)', 'warm', 2, NOW(), NOW()),
                                                                                                      (X'7b377c4c44644123b399a8fc896d0803', X'7b377c4c44644123b399a8fc896d896b', 'strict (엄격한)', 'strict', 3, NOW(), NOW()),
                                                                                                      (X'7b377c4c44644123b399a8fc896d0804', X'7b377c4c44644123b399a8fc896d896b', 'playful (장난스러운)', 'playful', 4, NOW(), NOW()),
                                                                                                      (X'7b377c4c44644123b399a8fc896d0805', X'7b377c4c44644123b399a8fc896d896b', 'energetic (활기찬)', 'energetic', 5, NOW(), NOW());

-- --------------------------------------------------------
-- 3. 주관식 섹션
-- --------------------------------------------------------
INSERT INTO survey_questions (id, title, type, sort_order, category, active, required, created_at, updated_at)
VALUES (X'10e0dcc508f846868e8c9a2cf692e5ad', '자주 사용하는 말버릇이나 추임새가 있나요?', 'SUBJECTIVE', 9, 'CHAT', true, true, NOW(), NOW());

INSERT INTO survey_questions (id, title, type, sort_order, category, active, required, created_at, updated_at)
VALUES (X'258b3cd9d9cb4ea89205610629d17638', '듣고 싶은 말이나 문구가 있나요?', 'SUBJECTIVE', 10, 'SPEECH', true, true, NOW(), NOW());

INSERT INTO survey_questions (id, title, type, sort_order, category, active, required, created_at, updated_at)
VALUES (X'41fed9ae56d5437698a12c62674265c5', '사용자를 부르는 호칭은 무엇인가요?', 'SUBJECTIVE', 11, 'CHAT', true, true, NOW(), NOW());