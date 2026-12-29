import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzeTextDensity,
  assemblePageSections,
  buildDashboardStats,
  calculateSusScore,
  chunkText,
  cleanSinglePageText,
  demoGenerateJson,
  detectSourceLanguage,
  isUniversityEmail,
  matchesSummaryVersionScript,
  matchesTargetLanguageScript,
  sanitizeQuickRevisionData,
  stripRepeatedHeadersFooters,
} from './lectureLogic.ts';
import {
  extractGroundedGlossaryTerms,
  filterGlossaryItems,
  isValidTechnicalTerm,
} from './glossaryKb.ts';
import {
  DEFAULT_AUDIO_CHUNK_SECONDS,
  encodeWavMono16Bit,
  mixAndResampleToMono16k,
  sliceMonoPcmIntoWavChunks,
  TARGET_AUDIO_SAMPLE_RATE,
} from '../src/utils/clientAudioSplitter.ts';

test('isUniversityEmail validates university domains and rejects personal email', () => {
  assert.equal(isUniversityEmail('student@stu.vau.ac.lk'), true);
  assert.equal(isUniversityEmail('lecturer@eng.pdn.ac.lk'), true);
  assert.equal(isUniversityEmail('USER@STU.VAU.AC.LK'), true);
  assert.equal(isUniversityEmail('someone@gmail.com'), false);
  assert.equal(isUniversityEmail('invalid-email'), false);
});

test('detectSourceLanguage identifies English, Sinhala, and Tamil accurately', () => {
  assert.equal(
    detectSourceLanguage(
      'Database Normalization removes data redundancy and enforces referential integrity via Primary Key and Foreign Key constraints.',
    ),
    'English',
  );
  assert.equal(
    detectSourceLanguage(
      'දත්ත සමුදාය සාමාන්‍යකරණය (Database Normalization) මගින් දත්ත අතිරික්තතාව අඩු කරයි.',
    ),
    'Sinhala',
  );
  assert.equal(
    detectSourceLanguage(
      'தரவுத்தள இயல்பாக்கம் (Database Normalization) என்பது தரவு மிகைமையை குறைக்கும் செயல்முறையாகும்.',
    ),
    'Tamil',
  );
});

test('chunkText keeps short text whole and splits large documents cleanly', () => {
  const shortText = 'One short paragraph about SDLC and Agile.';
  assert.deepEqual(chunkText(shortText, 500), [shortText]);

  const para = 'A'.repeat(240);
  const combined = `${para}\n\n${para}\n\n${para}`;
  const chunks = chunkText(combined, 500);
  assert.equal(chunks.length, 2);
  assert.ok(chunks[0].length <= 500);
  assert.ok(chunks[1].length <= 500);
});

test('cleanSinglePageText, stripRepeatedHeadersFooters, and assemblePageSections normalize PDF text', () => {
  const rawPage = cleanSinglePageText('algo-\nrithm\n• First bullet\nPage 1 of 4\nCourse Footer');
  assert.ok(rawPage.includes('algorithm'));
  assert.ok(rawPage.includes('- First bullet'));
  assert.ok(!rawPage.includes('Page 1 of 4'));

  const pages = [1, 2, 3, 4].map((num) => ({
    pageNum: num,
    usedOcr: false,
    text: `CS204 University Footer\nSlide content for topic ${num} covers Relational Database concepts.`,
  }));
  const stripped = stripRepeatedHeadersFooters(pages);
  assert.ok(!stripped[0].text.includes('CS204 University Footer'));

  const { assembled, pagesWithText } = assemblePageSections(pages);
  assert.equal(pagesWithText, 4);
  assert.ok(assembled.includes('--- Slide/Page 1 ---'));
  assert.ok(!assembled.includes('CS204 University Footer'));
});

test('analyzeTextDensity flags sparse metadata-only text and passes real lecture content', () => {
  const low = analyzeTextDensity('Chapter 1\nIT2014\nDr. Perera | University', 1, 1);
  assert.equal(low.isLowText, true);
  assert.ok(low.warning);

  const realNotes = [
    'Database Normalization is the systematic process of organizing relational tables to eliminate Data Redundancy and improve Data Integrity.',
    'First Normal Form requires atomic column values without repeating groups in any relational schema.',
    'Second Normal Form removes partial dependencies on a composite Primary Key across all non-key attributes.',
    'Third Normal Form eliminates transitive dependencies using Foreign Key relationships across normalized relations.',
  ].join('\n');
  const ok = analyzeTextDensity(realNotes, 1, 1);
  assert.equal(ok.isLowText, false);
  assert.equal(ok.warning, null);
});

test('calculateSusScore computes standard SUS formula (all-5 -> 100, all-1 -> 0, all-3 -> 50)', () => {
  assert.equal(calculateSusScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]), 100);
  assert.equal(calculateSusScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5]), 0);
  assert.equal(calculateSusScore([3, 3, 3, 3, 3, 3, 3, 3, 3, 3]), 50);
});

test('glossary extraction and filtering reject stopwords and ground terms in source text', () => {
  assert.equal(isValidTechnicalTerm('Chapter 1', 'x', 'y'), false);
  assert.equal(isValidTechnicalTerm('Primary Key', 'ප්‍රාථමික යතුර', 'முதன்மை விசை'), true);

  const src =
    'Database Normalization uses Primary Key and Foreign Key constraints in a Relational Database to reduce Data Redundancy.';
  const extracted = extractGroundedGlossaryTerms(src, 8);
  const terms = extracted.map((t) => t.term_en);
  assert.ok(terms.includes('Database Normalization'));
  assert.ok(terms.includes('Primary Key'));
  assert.ok(terms.includes('Foreign Key'));
  assert.ok(!terms.includes('Deadlock'));

  const filtered = filterGlossaryItems(
    [
      { term_en: 'Primary Key', meaning_si: 'si', meaning_ta: 'ta', explanation: 'exp' },
      { term_en: 'Deadlock', meaning_si: 'si', meaning_ta: 'ta', explanation: 'exp' },
      { term_en: 'Lecture', meaning_si: 'si', meaning_ta: 'ta', explanation: 'exp' },
    ],
    src,
    true,
  );
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].term_en, 'Primary Key');
});

test('sanitizeQuickRevisionData filters malformed items and caps indices', () => {
  const sanitized = sanitizeQuickRevisionData({
    mcqs: [
      { question: 'What is 1NF?', options: ['Atomic values', 'Duplicate rows'], correct_index: 99 },
      { question: 'Invalid MCQ with 1 option', options: ['Only one'], correct_index: 0 },
    ],
    flashcards: [
      { front: 'Primary Key', back: 'Unique row identifier' },
      { front: '', back: 'Missing front' },
    ],
    short_questions: [{ question: 'Define 3NF', answer: 'No transitive dependency.' }],
  });

  assert.equal(sanitized.mcqs.length, 1);
  assert.equal(sanitized.mcqs[0].correct_index, 0);
  assert.equal(sanitized.flashcards.length, 1);
  assert.equal(sanitized.short_questions.length, 1);
});

test('demoGenerateJson generates structured outputs for SUMMARIZE, HELPER_TRANSLATE, and QUICK_REVISION', () => {
  const sumRes = demoGenerateJson(
    'TASK_TYPE: SUMMARIZE\nTARGET_LANGUAGE: Tamil\nSUMMARY_LENGTH: detailed\nLECTURE_CONTENT: Database Normalization organizes tables. Primary Key uniquely identifies each record. Foreign Key links tables together.',
  );
  assert.equal(typeof sumRes.data.summary_text, 'string');
  assert.ok(Array.isArray(sumRes.data.key_points) && (sumRes.data.key_points as string[]).length > 0);
  assert.ok(Array.isArray(sumRes.data.glossary) && (sumRes.data.glossary as unknown[]).length >= 2);

  const helperRes = demoGenerateJson(
    'TASK_TYPE: HELPER_TRANSLATE\nSINHALA_MESSAGE: හෙට assignment එක submit කරන්නේ කීයටද?',
  );
  assert.ok(String(helperRes.data.tamil_meaning).length > 5);
  assert.ok(String(helperRes.data.suggested_sinhala_reply).length > 5);
  assert.ok(String(helperRes.data.reply_tamil_pronunciation).length > 5);

  const qrRes = demoGenerateJson(
    'TASK_TYPE: QUICK_REVISION\nTARGET_LANGUAGE: Simple English\nLECTURE_CONTENT: Normalization prevents anomalies. Primary Key ensures uniqueness.',
  );
  assert.ok(Array.isArray(qrRes.data.mcqs) && (qrRes.data.mcqs as unknown[]).length > 0);
  assert.ok(Array.isArray(qrRes.data.flashcards) && (qrRes.data.flashcards as unknown[]).length > 0);
});

test('matchesTargetLanguageScript verifies Tamil, Sinhala, and Simple English output scripts', () => {
  assert.equal(
    matchesTargetLanguageScript(
      'தகவல் பாதுகாப்பு அச்சுறுத்தல்கள் மற்றும் பலவீனங்கள் (Threats and Vulnerabilities) பற்றிய சுருக்கம்.',
      'Tamil',
    ),
    true,
  );
  assert.equal(
    matchesTargetLanguageScript(
      'A threat is a potential cause of harm, while a vulnerability is a weakness that the threat can exploit.',
      'Tamil',
    ),
    false,
  );
  assert.equal(
    matchesTargetLanguageScript(
      'තොරතුරු ආරක්ෂණ තර්ජන සහ දුර්වලතා (Threats and Vulnerabilities) පිළිබඳ සාරාංශය.',
      'Sinhala',
    ),
    true,
  );
  assert.equal(
    matchesTargetLanguageScript(
      'A threat is a potential cause of harm, while a vulnerability is a weakness that the threat can exploit.',
      'Sinhala',
    ),
    false,
  );
  assert.equal(
    matchesTargetLanguageScript(
      'Information security protects data confidentiality, integrity, and availability.',
      'Simple English',
    ),
    true,
  );
  assert.equal(
    matchesTargetLanguageScript(
      'தகவல் பாதுகாப்பு அச்சுறுத்தல்கள் மற்றும் பலவீனங்கள் பற்றிய சுருக்கம்.',
      'Simple English',
    ),
    false,
  );
  assert.equal(
    matchesTargetLanguageScript(
      'තොරතුරු ආරක්ෂණ තර්ජන සහ දුර්වලතා පිළිබඳ සාරාංශය.',
      'Tamil',
    ),
    false,
  );
  assert.equal(
    matchesSummaryVersionScript(
      'தகவல் பாதுகாப்பு அச்சுறுத்தல்கள் மற்றும் பலவீனங்கள் பற்றிய சுருக்கம்.',
      ['A threat can cause harm to an information system and exploit a weakness.'],
      'Tamil',
    ),
    false,
  );
  assert.equal(
    matchesSummaryVersionScript(
      'තොරතුරු ආරක්ෂණ තර්ජන සහ දුර්වලතා පිළිබඳ සාරාංශය.',
      ['තර්ජනයක් යනු පද්ධතියකට හානි කළ හැකි විභව හේතුවකි.'],
      'Sinhala',
    ),
    true,
  );
});

test('audio splitter resamples stereo to 12 kHz mono WAV chunks under 2.7 MB', () => {
  // 2 seconds of stereo 44.1 kHz signal
  const len = 44100 * 2;
  const left = new Float32Array(len).fill(0.5);
  const right = new Float32Array(len).fill(-0.1);
  const mono = mixAndResampleToMono16k([left, right], 44100, TARGET_AUDIO_SAMPLE_RATE);

  assert.equal(mono.length, TARGET_AUDIO_SAMPLE_RATE * 2);
  assert.ok(Math.abs(mono[100] - 0.2) < 0.001);

  const wav = encodeWavMono16Bit(mono, TARGET_AUDIO_SAMPLE_RATE);
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const riff = String.fromCharCode(wav[0], wav[1], wav[2], wav[3]);
  const wave = String.fromCharCode(wav[8], wav[9], wav[10], wav[11]);
  assert.equal(riff, 'RIFF');
  assert.equal(wave, 'WAVE');
  assert.equal(view.getUint16(20, true), 1); // PCM
  assert.equal(view.getUint16(22, true), 1); // mono
  assert.equal(view.getUint32(24, true), TARGET_AUDIO_SAMPLE_RATE);
  assert.equal(view.getUint16(34, true), 16); // 16-bit
  assert.equal(wav.byteLength, 44 + mono.length * 2);

  // 220 seconds should split into 2 chunks (110s + 110s), each ~2.64 MB (< 2.7 MB)
  const longPcm = new Float32Array(TARGET_AUDIO_SAMPLE_RATE * 220);
  const chunks = sliceMonoPcmIntoWavChunks(
    longPcm,
    TARGET_AUDIO_SAMPLE_RATE,
    DEFAULT_AUDIO_CHUNK_SECONDS,
  );
  assert.equal(chunks.length, 2);
  for (const chunk of chunks) {
    assert.ok(chunk.byteLength < 2.7 * 1024 * 1024);
  }
});

test('buildDashboardStats aggregates real totals, languages, subjects, and recent activity accurately', () => {
  const empty = buildDashboardStats({
    lectures: [],
    summaries: [],
    summaryLanguages: [],
    quickRevisions: [],
    glossaryTerms: [],
    commTranslations: [],
  });
  assert.deepEqual(empty.totals, {
    lectures: 0,
    summaries: 0,
    saved_summaries: 0,
    glossary_terms: 0,
    quick_revisions: 0,
    helper_translations: 0,
  });
  assert.deepEqual(empty.by_language, { Tamil: 0, Sinhala: 0, 'Simple English': 0 });
  assert.deepEqual(empty.top_subjects, []);
  assert.deepEqual(empty.recent_activity, []);

  const stats = buildDashboardStats({
    lectures: [
      { id: 1, title: 'SQL Basics', subject: 'Databases', createdAt: '2026-12-01T10:00:00Z' },
      { id: 2, title: 'Normalization', subject: 'Databases', createdAt: '2026-12-02T10:00:00Z' },
      { id: 3, title: 'OSI Model', subject: 'Networks', createdAt: '2026-12-03T10:00:00Z' },
    ],
    summaries: [
      { id: 10, lectureId: 1, summaryLength: 'short', isSavedToLibrary: true, createdAt: '2026-12-01T10:01:00Z' },
      { id: 11, lectureId: 2, summaryLength: 'detailed', isSavedToLibrary: false, createdAt: '2026-12-02T10:01:00Z' },
      { id: 12, lectureId: 3, summaryLength: 'detailed', isSavedToLibrary: true, createdAt: '2026-12-03T10:01:00Z' },
    ],
    summaryLanguages: [
      { summaryId: 10, targetLanguage: 'Tamil', createdAt: '2026-12-01T10:01:00Z' },
      { summaryId: 10, targetLanguage: 'Tamil', createdAt: '2026-12-01T10:05:00Z' },
      { summaryId: 10, targetLanguage: 'Sinhala', createdAt: '2026-12-04T09:00:00Z' },
      { summaryId: 11, targetLanguage: 'Simple English', createdAt: '2026-12-02T10:01:00Z' },
      { summaryId: 12, targetLanguage: 'Tamil', createdAt: '2026-12-03T10:01:00Z' },
    ],
    quickRevisions: [
      { summaryId: 11, targetLanguage: 'Simple English', createdAt: '2026-12-05T08:00:00Z' },
    ],
    glossaryTerms: [
      { lectureId: 1 },
      { lectureId: 1 },
      { lectureId: 2 },
    ],
    commTranslations: [
      { id: 50, sinhalaInput: 'හෙට assignment එක කීයටද?', createdAt: '2026-12-06T12:00:00Z' },
    ],
  });

  assert.deepEqual(stats.totals, {
    lectures: 3,
    summaries: 3,
    saved_summaries: 2,
    glossary_terms: 3,
    quick_revisions: 1,
    helper_translations: 1,
  });
  assert.deepEqual(stats.by_language, {
    Tamil: 2,
    Sinhala: 1,
    'Simple English': 1,
  });
  assert.deepEqual(stats.by_length, { short: 1, detailed: 2 });
  assert.deepEqual(stats.top_subjects, [
    { subject: 'Databases', count: 2 },
    { subject: 'Networks', count: 1 },
  ]);
  assert.equal(stats.recent_activity[0].type, 'helper');
  assert.equal(stats.recent_activity[1].type, 'revision');
  assert.equal(stats.recent_activity[2].type, 'summary');
  assert.equal(stats.recent_activity[2].subtitle, 'Translated to Sinhala');
});

