import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSummaryMarkdown } from './summaryFormat';

test('splits flattened Tamil audio summary into separate headings and bullet lines', () => {
  const flattened =
    '## தரவுத்தள வடிவமைப்பு (Database Design) - தரவுத்தள வடிவமைப்பு என்பது தரவுகளை ஒரு சரியான மற்றும் பொருத்தமான கட்டமைப்பில் (structure) ஒழுங்கமைத்துச் சேமிக்கும் செயல்முறையாகும். - நன்கு வடிவமைக்கப்பட்ட தரவுத்தளம் பயன்படுத்துவதற்கும் எளிதானது. - தரவுத்தள வடிவமைப்புப் படிநிலைகள்: தேவைகளைச் சேகரித்தல் (Requirements Collection) → ER-தொடர்புநிலை வரைபடமாக்கல் → இயல்பாக்கம் (Normalization). ## தரவு மிகை (Data Redundancy) - ஒரே தகவலைத் தேவையின்றி பல இடங்களில் சேமிப்பது தரவு மிகை எனப்படும். - எடுத்துக்காட்டு: விரிவுரையாளர் Dr. Silva-க்குப் பதிலாக Dr. Fernando என மாற்றப்படும்போது முரண்பாடு ஏற்படும். ## தரவு முரண்பாடுகள் (Data Anomalies) - இவை மூன்று வகைப்படும்: புதுப்பிப்பு முரண்பாடு, செருகல் முரண்பாடு, நீக்கல் முரண்பாடு.';

  const normalized = normalizeSummaryMarkdown(flattened);
  const lines = normalized.split('\n').filter(Boolean);

  assert.equal(lines[0], '## தரவுத்தள வடிவமைப்பு (Database Design)');
  assert.ok(lines[1].startsWith('- தரவுத்தள வடிவமைப்பு என்பது'));
  assert.ok(lines[2].startsWith('- நன்கு வடிவமைக்கப்பட்ட'));
  assert.ok(lines[3].includes('ER-தொடர்புநிலை வரைபடமாக்கல்'));
  assert.ok(lines.includes('## தரவு மிகை (Data Redundancy)'));
  assert.ok(lines.some((l) => l.startsWith('- எடுத்துக்காட்டு:') && l.includes('Dr. Silva-க்குப்')));
  assert.ok(lines.includes('## தரவு முரண்பாடுகள் (Data Anomalies)'));
  assert.ok(lines.some((l) => l.startsWith('- இவை மூன்று வகைப்படும்:')));
});

test('converts escaped literal \\n sequences into real line breaks', () => {
  const input = '## Main Topic\\n- First point\\n- Second point\\n\\n## Next Topic\\n- Third point';
  const normalized = normalizeSummaryMarkdown(input);
  assert.equal(
    normalized,
    '## Main Topic\n\n- First point\n- Second point\n\n## Next Topic\n\n- Third point',
  );
});

test('preserves C# text, short heading dashes, and simple arithmetic', () => {
  const input = '## Unit 1 - Normalization\n\n- Learn C# programming basics\n- Compute 10 - 5 in SQL';
  const normalized = normalizeSummaryMarkdown(input);
  assert.equal(
    normalized,
    '## Unit 1 - Normalization\n\n- Learn C# programming basics\n- Compute 10 - 5 in SQL',
  );
});

test('splits inline numbered lists from short summary heading', () => {
  const input =
    '## Main Topic 1. First important concept explained clearly. 2. Second important concept explained clearly. 3. Third important concept explained clearly.';
  const normalized = normalizeSummaryMarkdown(input);
  const lines = normalized.split('\n').filter(Boolean);
  assert.equal(lines[0], '## Main Topic');
  assert.equal(lines[1], '1. First important concept explained clearly.');
  assert.equal(lines[2], '2. Second important concept explained clearly.');
  assert.equal(lines[3], '3. Third important concept explained clearly.');
});

test('prevents overlong heading without dashes from swallowing entire paragraph', () => {
  const input =
    '## Database Normalization: Normalization organizes relational tables cleanly to reduce redundancy and prevent update, insertion, and deletion anomalies across large university datasets.';
  const normalized = normalizeSummaryMarkdown(input);
  const lines = normalized.split('\n').filter(Boolean);
  assert.equal(lines[0], '## Database Normalization');
  assert.ok(lines[1].startsWith('Normalization organizes relational tables cleanly'));
});
