-- --------------------------------------------------------
-- 1. 영상 생성 섹션 (Video Generation) - 카테고리: VIDEO
-- --------------------------------------------------------

-- Q1. 분위기 (Aura)
INSERT INTO survey_questions (id, title, type, sort_order, prompt_type, category, active, required, created_at, updated_at)
VALUES (X'8d010054578d4e9cba53a018ad06c5be', 'AI 동반자의 전체적인 분위기(Aura)는?', 'OBJECTIVE', 1, 'VIDEO', 'AURA', true, true, NOW(), NOW());

-- Options for Q1 (프롬프트 값 포함 - Python 양식에 맞게 수정)
INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'8d010054578d4e9cba53a018ad060101', X'8d010054578d4e9cba53a018ad06c5be', '다정하고 온화한 타입',
                                                                                                       'Warm and welcoming atmosphere. Lighting must be natural, clear, and fully consistent with the source image.', 1, NOW(), NOW()),
                                                                                                      (X'8d010054578d4e9cba53a018ad060102', X'8d010054578d4e9cba53a018ad06c5be', '차갑고 세련된 타입',
                                                                                                       'Cool and professional atmosphere. Lighting must be clean, neutral, and consistent with the source image.', 2, NOW(), NOW()),
                                                                                                      (X'8d010054578d4e9cba53a018ad060103', X'8d010054578d4e9cba53a018ad06c5be', '장난스럽고 활기찬 타입',
                                                                                                       'Bright and cheerful atmosphere. Lighting must be soft, clear, and consistent with the source image.', 3, NOW(), NOW()),
                                                                                                      (X'8d010054578d4e9cba53a018ad060104', X'8d010054578d4e9cba53a018ad06c5be', '성숙하고 무게감 있는 타입',
                                                                                                       'Dignified and weighty atmosphere. Lighting must be natural and consistent with the source image.', 4, NOW(), NOW()),
                                                                                                      (X'8d010054578d4e9cba53a018ad060105', X'8d010054578d4e9cba53a018ad06c5be', '에너지 넘치는 타입',
                                                                                                       'Bright and lively atmosphere. Lighting must be clear and consistent with the source image.', 5, NOW(), NOW());

-- Q2. 움직임 (Movement)
INSERT INTO survey_questions (id, title, type, sort_order, prompt_type, category, active, required, created_at, updated_at)
VALUES (X'a8f45d18d7ca46c9bfeceba75e566dcb', '대화할 때 움직임의 스타일은?', 'OBJECTIVE', 2, 'VIDEO', 'MOVEMENT', true, true, NOW(), NOW());

-- Options for Q2 (프롬프트 값 포함)
INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'a8f45d18d7ca46c9bfeceba75e560201', X'a8f45d18d7ca46c9bfeceba75e566dcb', '차분하게 고정된 자세',
                                                                                                       'Calm and stable posture, minimal body movement, grounded presence.', 1, NOW(), NOW()),
                                                                                                      (X'a8f45d18d7ca46c9bfeceba75e560202', X'a8f45d18d7ca46c9bfeceba75e566dcb', '크고 시원한 제스처',
                                                                                                       'Broad, confident, and open gestures, occupying space dynamically.', 2, NOW(), NOW()),
                                                                                                      (X'a8f45d18d7ca46c9bfeceba75e560203', X'a8f45d18d7ca46c9bfeceba75e566dcb', '활기차고 리듬감 있는 동작',
                                                                                                       'Rhythmic and bouncy energy, light movements.', 3, NOW(), NOW());

-- Q3. 매력 포인트 (Smile Point)
INSERT INTO survey_questions (id, title, type, sort_order, prompt_type, category, active, required, created_at, updated_at)
VALUES (X'870ab6fbd3374ba8bbada92ab9d92add', '웃을 때 가장 매력적인 포인트는?', 'OBJECTIVE', 3, 'VIDEO', 'SMILE', true, true, NOW(), NOW());

-- Options for Q3 (프롬프트 값 포함)
INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'870ab6fbd3374ba8bbada92ab9d90301', X'870ab6fbd3374ba8bbada92ab9d92add', '휘어지는 눈매',
                                                                                                       'Genuine smile reaching the eyes (crinkling crescent shape).', 1, NOW(), NOW()),
                                                                                                      (X'870ab6fbd3374ba8bbada92ab9d90302', X'870ab6fbd3374ba8bbada92ab9d92add', '살짝 올라가는 입꼬리',
                                                                                                       'Subtle and polite smile, corners of mouth gently lifted.', 2, NOW(), NOW()),
                                                                                                      (X'870ab6fbd3374ba8bbada92ab9d90303', X'870ab6fbd3374ba8bbada92ab9d92add', '수줍게 붉어지는 볼',
                                                                                                       'Shy demeanor, slight head tilt, sweet expression.', 3, NOW(), NOW()),
                                                                                                      (X'870ab6fbd3374ba8bbada92ab9d90304', X'870ab6fbd3374ba8bbada92ab9d92add', '들썩이는 눈썹',
                                                                                                       'Expressive eyebrows, animated and engaging face.', 4, NOW(), NOW());

-- Q4. 시선 처리 (Gaze)
INSERT INTO survey_questions (id, title, type, sort_order, prompt_type, category, active, required, created_at, updated_at)
VALUES (X'647b3687295547fdac0436bb1880e9c7', '카메라(나)를 바라보는 시선의 깊이는?', 'OBJECTIVE', 4, 'VIDEO', 'GAZE', true, true, NOW(), NOW());

-- Options for Q4 (프롬프트 값 포함)
INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'647b3687295547fdac0436bb18800401', X'647b3687295547fdac0436bb1880e9c7', '깊고 진한 아이컨택',
                                                                                                       'Deep, intense eye contact directly with the viewer.', 1, NOW(), NOW()),
                                                                                                      (X'647b3687295547fdac0436bb18800402', X'647b3687295547fdac0436bb1880e9c7', '편안하고 자연스러운 시선',
                                                                                                       'Relaxed and comfortable gaze, treating the lens like a friend.', 2, NOW(), NOW()),
                                                                                                      (X'647b3687295547fdac0436bb18800403', X'647b3687295547fdac0436bb1880e9c7', '반짝이고 호기심 어린 시선',
                                                                                                       'Curious and engaging gaze with sparkles in the eyes.', 3, NOW(), NOW());

-- --------------------------------------------------------
-- 2. 음성/챗봇 섹션
-- --------------------------------------------------------

-- Q5. 기본 언어 스타일
INSERT INTO survey_questions (id, title, type, sort_order, prompt_type, category, active, required, created_at, updated_at)
VALUES (X'20c31b56bf674d9b803b9eecf172f153', '기본 언어 스타일을 선택해주세요', 'OBJECTIVE', 5, 'SPEECH', 'LANGUAGE_STYLE', true, true, NOW(), NOW());

INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'20c31b56bf674d9b803b9eecf1720501', X'20c31b56bf674d9b803b9eecf172f153', '존댓말', 'formal', 1, NOW(), NOW()),
                                                                                                      (X'20c31b56bf674d9b803b9eecf1720502', X'20c31b56bf674d9b803b9eecf172f153', '반말', 'casual', 2, NOW(), NOW());

-- Q6. 말하는 속도
INSERT INTO survey_questions (id, title, type, sort_order, prompt_type, category, active, required, created_at, updated_at)
VALUES (X'021899823aee4313b80e51602bb63d36', '평소 말하는 속도는 어떤가요?', 'OBJECTIVE', 6, 'SPEECH', 'SPEECH_TEMPO', true, true, NOW(), NOW());

INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'021899823aee4313b80e51602bb60601', X'021899823aee4313b80e51602bb63d36', '말이 빠르고 급한 편', 'fast', 1, NOW(), NOW()),
                                                                                                      (X'021899823aee4313b80e51602bb60602', X'021899823aee4313b80e51602bb63d36', '적당한 속도', 'moderate', 2, NOW(), NOW()),
                                                                                                      (X'021899823aee4313b80e51602bb60603', X'021899823aee4313b80e51602bb63d36', '말이 느린 편', 'slow', 3, NOW(), NOW());

-- Q7. 대화 스타일
INSERT INTO survey_questions (id, title, type, sort_order, prompt_type, category, active, required, created_at, updated_at)
VALUES (X'b8508704bb34431fb63939b6614aef8d', '대화 스타일은 어떠한 편인가요?', 'OBJECTIVE', 7, 'SPEECH', 'DIALOGUE_STYLE', true, true, NOW(), NOW());

INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'b8508704bb34431fb63939b6614a0701', X'b8508704bb34431fb63939b6614aef8d', '설명하듯 또박또박 말하는 스타일', 'explanatory', 1, NOW(), NOW()),
                                                                                                      (X'b8508704bb34431fb63939b6614a0702', X'b8508704bb34431fb63939b6614aef8d', '자연스럽고 편안하게 이어가는 스타일', 'natural', 2, NOW(), NOW()),
                                                                                                      (X'b8508704bb34431fb63939b6614a0703', X'b8508704bb34431fb63939b6614aef8d', '친화력이 강하게 느껴지는 스타일', 'friendly', 3, NOW(), NOW()),
                                                                                                      (X'b8508704bb34431fb63939b6614a0704', X'b8508704bb34431fb63939b6614aef8d', '조용하며 부드러운 스타일', 'gentle', 4, NOW(), NOW());

-- Q8. 성격 키워드 (Personality)
-- prompt_type = 'VIDEO', category = 'PERSONALITY' → QuestionCategory.PERSONALITY와 매핑
-- prompt 값(calm, warm 등)은 소문자로 저장 → VideoPromptBuilder에서 Personality enum으로 변환 시 toUpperCase 사용
INSERT INTO survey_questions (id, title, type, sort_order, prompt_type, category, active, required, created_at, updated_at)
VALUES (X'7b377c4c44644123b399a8fc896d896b', '평소 성격에 가장 가까운 키워드를 선택해주세요', 'OBJECTIVE', 8, 'VIDEO', 'PERSONALITY', true, true, NOW(), NOW());

INSERT INTO survey_options (id, question_id, content, prompt, sort_order, created_at, updated_at) VALUES
                                                                                                      (X'7b377c4c44644123b399a8fc896d0801', X'7b377c4c44644123b399a8fc896d896b', 'calm (차분한)', 'calm', 1, NOW(), NOW()),
                                                                                                      (X'7b377c4c44644123b399a8fc896d0802', X'7b377c4c44644123b399a8fc896d896b', 'warm (따뜻한)', 'warm', 2, NOW(), NOW()),
                                                                                                      (X'7b377c4c44644123b399a8fc896d0803', X'7b377c4c44644123b399a8fc896d896b', 'strict (엄격한)', 'strict', 3, NOW(), NOW()),
                                                                                                      (X'7b377c4c44644123b399a8fc896d0804', X'7b377c4c44644123b399a8fc896d896b', 'playful (장난스러운)', 'playful', 4, NOW(), NOW()),
                                                                                                      (X'7b377c4c44644123b399a8fc896d0805', X'7b377c4c44644123b399a8fc896d896b', 'energetic (활기찬)', 'energetic', 5, NOW(), NOW());

-- --------------------------------------------------------
-- 3. 주관식 섹션
-- --------------------------------------------------------
INSERT INTO survey_questions (id, title, type, sort_order, prompt_type, category, active, required, created_at, updated_at)
VALUES (X'10e0dcc508f846868e8c9a2cf692e5ad', '자주 사용하는 말버릇이나 추임새가 있나요?', 'SUBJECTIVE', 9, 'CHAT', 'VERBAL_HABITS', true, false, NOW(), NOW());

INSERT INTO survey_questions (id, title, type, sort_order, prompt_type, category, active, required, created_at, updated_at)
VALUES (X'258b3cd9d9cb4ea89205610629d17638', '듣고 싶은 말이나 문구가 있나요?', 'SUBJECTIVE', 10, 'SPEECH', 'CATCHPHRASE', true, false, NOW(), NOW());

INSERT INTO survey_questions (id, title, type, sort_order, prompt_type, category, active, required, created_at, updated_at)
VALUES (X'41fed9ae56d5437698a12c62674265c5', '사용자를 부르는 호칭은 무엇인가요?', 'SUBJECTIVE', 11, 'CHAT', 'USER_NICKNAME', true, false, NOW(), NOW());

-- --------------------------------------------------------
-- 4. Pose 데이터 (IDLE + ACTION)
-- --------------------------------------------------------
-- Personality enum과의 매핑:
--   survey_options.prompt (소문자) → toUpperCase() → Personality enum
--   calm  → CALM, warm → WARM, strict → STRICT, playful → PLAYFUL, energetic → ENERGETIC
-- pose_emotions.personalities는 Personality enum의 STRING 값(대문자)으로 저장

-- IDLE Poses (personality당 1개씩 - Python IDLE_POSES 양식에 맞게 수정)
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
                                                                            (X'a1b7a5b8e6f04f5a8e1a9e1e1a1a1a1a', 'calm_idle',     'standing with a calm and professional posture, maintaining a steady gaze with minimal movement',          'IDLE', NOW(), NOW()),
                                                                            (X'b2c8b6c9f7014f6b9f2b0f2f2b2b2b2b', 'warm_idle',     'standing comfortably with a gentle smile, displaying subtle chest movements indicating calmness',          'IDLE', NOW(), NOW()),
                                                                            (X'c3d9c7da08124f7ca03c10303c3c3c3c', 'strict_idle',   'standing with a dignified and stable posture, looking calmly at the camera',                              'IDLE', NOW(), NOW()),
                                                                            (X'd4e0d8eb19234f8db14d11414d4d4d4d', 'playful_idle',  'standing with a light and cheerful vibe, showing subtle rhythmic body swaying',                           'IDLE', NOW(), NOW()),
                                                                            (X'e5f1e9fc2a344f9ec25e12525e5e5e5e', 'energetic_idle','standing with an open chest and active posture, looking ready to move',                                   'IDLE', NOW(), NOW());

INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'a1b7a5b8e6f04f5a8e1a9e1e1a1a1a1a', 'CALM'),
                                                       (X'b2c8b6c9f7014f6b9f2b0f2f2b2b2b2b', 'WARM'),
                                                       (X'c3d9c7da08124f7ca03c10303c3c3c3c', 'STRICT'),
                                                       (X'd4e0d8eb19234f8db14d11414d4d4d4d', 'PLAYFUL'),
                                                       (X'e5f1e9fc2a344f9ec25e12525e5e5e5e', 'ENERGETIC');

-- ACTION Poses (Python ACTION_DB 양식에 맞게 수정 - 하나의 pose가 여러 personality 태그를 가질 수 있음)

-- frontal_smile: warm, calm, playful, energetic
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'f602fa0d3b4540af936f13636f6f6f6f', 'frontal_smile', 'facing the camera directly and offering a warm, natural smile', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'f602fa0d3b4540af936f13636f6f6f6f', 'WARM'),
                                                       (X'f602fa0d3b4540af936f13636f6f6f6f', 'CALM'),
                                                       (X'f602fa0d3b4540af936f13636f6f6f6f', 'PLAYFUL'),
                                                       (X'f602fa0d3b4540af936f13636f6f6f6f', 'ENERGETIC');

-- wink: playful, energetic
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'07130b1e4c5641b0a470147470707070', 'wink', 'giving a playful wink with one eye while looking straight at the camera lens', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'07130b1e4c5641b0a470147470707070', 'PLAYFUL'),
                                                       (X'07130b1e4c5641b0a470147470707070', 'ENERGETIC');

-- hand_v_sign: warm, calm, playful, energetic
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'18241c2f5d6742c1b581158581818181', 'hand_v_sign', 'lifting one hand near the eye to make a cute V-sign gesture', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'18241c2f5d6742c1b581158581818181', 'WARM'),
                                                       (X'18241c2f5d6742c1b581158581818181', 'CALM'),
                                                       (X'18241c2f5d6742c1b581158581818181', 'PLAYFUL'),
                                                       (X'18241c2f5d6742c1b581158581818181', 'ENERGETIC');

-- head_tilt: warm, calm
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'29352d306e7843d2c692169692929292', 'head_tilt', 'tilting the head slightly to the side in a friendly and cute manner', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'29352d306e7843d2c692169692929292', 'WARM'),
                                                       (X'29352d306e7843d2c692169692929292', 'CALM');

-- arms_crossed: warm, calm, energetic, strict
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'3a463e417f8944e3d7a317a7a3a3a3a3', 'arms_crossed', 'confidently crossing arms across the chest while maintaining a bright smile', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'3a463e417f8944e3d7a317a7a3a3a3a3', 'WARM'),
                                                       (X'3a463e417f8944e3d7a317a7a3a3a3a3', 'CALM'),
                                                       (X'3a463e417f8944e3d7a317a7a3a3a3a3', 'ENERGETIC'),
                                                       (X'3a463e417f8944e3d7a317a7a3a3a3a3', 'STRICT');

-- cheek_poke: playful, energetic
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'4b574f52809a45f4e8b418b8b4b4b4b4', 'cheek_poke', 'poking one cheek with an index finger while slightly puffing out the cheeks cutely', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'4b574f52809a45f4e8b418b8b4b4b4b4', 'PLAYFUL'),
                                                       (X'4b574f52809a45f4e8b418b8b4b4b4b4', 'ENERGETIC');

-- fists_under_chin: playful, energetic, warm
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'5c68506391ab4605f9c519c9c5c5c5c5', 'fists_under_chin', 'placing two clenched fists or palms under the chin in a cute flower cup pose', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'5c68506391ab4605f9c519c9c5c5c5c5', 'PLAYFUL'),
                                                       (X'5c68506391ab4605f9c519c9c5c5c5c5', 'ENERGETIC'),
                                                       (X'5c68506391ab4605f9c519c9c5c5c5c5', 'WARM');

-- finger_heart: warm, playful, energetic
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'6d796174a2bc47160ad61adada6d6d6d', 'finger_heart', 'crossing the thumb and index finger to make a small Korean finger heart gesture', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'6d796174a2bc47160ad61adada6d6d6d', 'WARM'),
                                                       (X'6d796174a2bc47160ad61adada6d6d6d', 'PLAYFUL'),
                                                       (X'6d796174a2bc47160ad61adada6d6d6d', 'ENERGETIC');

-- chin_rest: calm, warm
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'7e8a7285b3cd48271be71bebeb7e7e7e', 'chin_rest', 'resting the chin on one hand and gazing deeply into the camera lens', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'7e8a7285b3cd48271be71bebeb7e7e7e', 'CALM'),
                                                       (X'7e8a7285b3cd48271be71bebeb7e7e7e', 'WARM');

-- look_side_laugh: calm, warm, playful, energetic
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'8f9b8396c4de49382cf81cfcfc8f8f8f', 'look_side_laugh', 'Solo shot. Turning head slightly to interact with invisible friend, then turning back with a big joyful smile.', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'8f9b8396c4de49382cf81cfcfc8f8f8f', 'CALM'),
                                                       (X'8f9b8396c4de49382cf81cfcfc8f8f8f', 'WARM'),
                                                       (X'8f9b8396c4de49382cf81cfcfc8f8f8f', 'PLAYFUL'),
                                                       (X'8f9b8396c4de49382cf81cfcfc8f8f8f', 'ENERGETIC');

-- half_heart: calm, warm, playful, energetic
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'90ac9407d5ef4a493d091d0d0d909090', 'half_heart', 'Solo shot. Arching one arm over head to make a large half-heart shape.', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'90ac9407d5ef4a493d091d0d0d909090', 'CALM'),
                                                       (X'90ac9407d5ef4a493d091d0d0d909090', 'WARM'),
                                                       (X'90ac9407d5ef4a493d091d0d0d909090', 'PLAYFUL'),
                                                       (X'90ac9407d5ef4a493d091d0d0d909090', 'ENERGETIC');

-- shoulder_lean: calm, warm
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'a1bda518e6f04b5a4e1a2e1e1ea1a1a1', 'shoulder_lean', 'Solo shot. Leaning head and body sideways against empty air as if resting on a shoulder.', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'a1bda518e6f04b5a4e1a2e1e1ea1a1a1', 'CALM'),
                                                       (X'a1bda518e6f04b5a4e1a2e1e1ea1a1a1', 'WARM');

-- cover_mouth_laugh: calm, warm, playful, energetic
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'b2ceb629f7014c6b5f2b3f2f2fb2b2b2', 'cover_mouth_laugh', 'bringing one hand up to cover the mouth while smiling shyly', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'b2ceb629f7014c6b5f2b3f2f2fb2b2b2', 'CALM'),
                                                       (X'b2ceb629f7014c6b5f2b3f2f2fb2b2b2', 'WARM'),
                                                       (X'b2ceb629f7014c6b5f2b3f2f2fb2b2b2', 'PLAYFUL'),
                                                       (X'b2ceb629f7014c6b5f2b3f2f2fb2b2b2', 'ENERGETIC');

-- funny_face: playful, energetic
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'c3dfc73a08124d7c603c4030303c3c3c', 'funny_face', 'making a playful and silly face by scrunching the nose', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'c3dfc73a08124d7c603c4030303c3c3c', 'PLAYFUL'),
                                                       (X'c3dfc73a08124d7c603c4030303c3c3c', 'ENERGETIC');

-- open_mouth_smile: energetic, warm, calm
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'd4e0d84b19234e8d714d5141414d4d4d', 'open_mouth_smile', 'showing a candid, refreshing smile with the mouth slightly parted', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'd4e0d84b19234e8d714d5141414d4d4d', 'ENERGETIC'),
                                                       (X'd4e0d84b19234e8d714d5141414d4d4d', 'WARM'),
                                                       (X'd4e0d84b19234e8d714d5141414d4d4d', 'CALM');

-- eyes_closed_smile: calm, warm
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'e5f1e95c2a344f9e825e6252525e5e5e', 'eyes_closed_smile', 'gently closing both eyes with a peaceful and happy smile', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'e5f1e95c2a344f9e825e6252525e5e5e', 'CALM'),
                                                       (X'e5f1e95c2a344f9e825e6252525e5e5e', 'WARM');

-- chic_smirk: strict, calm
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'f602fa6d3b4540af936f7363636f6f6f', 'chic_smirk', 'looking at camera with cool eyes while one corner of mouth curls up in a smirk', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'f602fa6d3b4540af936f7363636f6f6f', 'STRICT'),
                                                       (X'f602fa6d3b4540af936f7363636f6f6f', 'CALM');

-- hands_on_waist: energetic, strict
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'07130b7e4c5641b0a470847470707070', 'hands_on_waist', 'standing in a confident power pose with both hands on the waist', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'07130b7e4c5641b0a470847470707070', 'ENERGETIC'),
                                                       (X'07130b7e4c5641b0a470847470707070', 'STRICT');

-- playful_salute: energetic, playful
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'18241c8f5d6742c1b581958581818181', 'playful_salute', 'raising one hand to the eyebrow in a playful salute gesture', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'18241c8f5d6742c1b581958581818181', 'ENERGETIC'),
                                                       (X'18241c8f5d6742c1b581958581818181', 'PLAYFUL');

-- double_thumbs_up: energetic, playful
INSERT INTO poses (id, name, prompt, pose_type, created_at, updated_at) VALUES
    (X'29352d906e7843d2c692a69692929292', 'double_thumbs_up', 'extending both arms forward to show an enthusiastic double thumbs-up', 'ACTION', NOW(), NOW());
INSERT INTO pose_emotions (pose_id, personalities) VALUES
                                                       (X'29352d906e7843d2c692a69692929292', 'ENERGETIC'),
                                                       (X'29352d906e7843d2c692a69692929292', 'PLAYFUL');