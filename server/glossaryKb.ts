export interface GlossaryEntry {
  term_en: string;
  meaning_si: string;
  meaning_ta: string;
  explanation: string;
}

export const TECHNICAL_GLOSSARY_KB: GlossaryEntry[] = [
  {
    term_en: 'Software Engineering',
    meaning_si: 'මෘදුකාංග ඉංජිනේරු විද්‍යාව',
    meaning_ta: 'மென்பொருள் பொறியியல்',
    explanation: 'Systematic application of engineering principles to design, develop, test, and maintain software systems.',
  },
  {
    term_en: 'Software Development Life Cycle',
    meaning_si: 'මෘදුකාංග සංවර්ධන ජීවන චක්‍රය (SDLC)',
    meaning_ta: 'மென்பொருள் உருவாக்க வாழ்க்கைச் சுழற்சி (SDLC)',
    explanation: 'Structured sequence of phases (planning, requirements, design, coding, testing, maintenance) used to build software.',
  },
  {
    term_en: 'SDLC',
    meaning_si: 'මෘදුකාංග සංවර්ධන ජීවන චක්‍රය',
    meaning_ta: 'மென்பொருள் உருவாக்க வாழ்க்கைச் சுழற்சி',
    explanation: 'Framework defining the stages of software creation from initial requirements analysis to deployment and maintenance.',
  },
  {
    term_en: 'Agile',
    meaning_si: 'චපල / ක්‍රමවේදී පුනරාවර්තන සංවර්ධනය',
    meaning_ta: 'விரைவு மென்பொருள் உருவாக்க முறைமை (Agile)',
    explanation: 'Iterative software development approach emphasizing short delivery cycles, continuous feedback, and adaptability.',
  },
  {
    term_en: 'Waterfall',
    meaning_si: 'දියඇලි ක්‍රමවේදය',
    meaning_ta: 'நீர்வீழ்ச்சி மாதிரி (Waterfall)',
    explanation: 'Sequential software process model where each phase must finish before the next begins.',
  },
  {
    term_en: 'Scrum',
    meaning_si: 'ස්ක්‍රම් ක්‍රමවේදය',
    meaning_ta: 'ஸ்க்ரம் செயல்முறை',
    explanation: 'Popular Agile framework organizing work into fixed-length sprints with defined team roles and daily stand-ups.',
  },
  {
    term_en: 'Sprint',
    meaning_si: 'කෙටි සංවර්ධන වාරය',
    meaning_ta: 'குறுகிய உருவாக்கச் சுழற்சி (Sprint)',
    explanation: 'Time-boxed iteration (typically 1–4 weeks) in Agile/Scrum during which a usable increment is completed.',
  },
  {
    term_en: 'Requirements Engineering',
    meaning_si: 'අවශ්‍යතා ඉංජිනේරුකරණය',
    meaning_ta: 'தேவைகள் பொறியியல்',
    explanation: 'Process of eliciting, analyzing, specifying, and validating stakeholder needs for a software system.',
  },
  {
    term_en: 'Functional Requirement',
    meaning_si: 'ක්‍රියාකාරී අවශ්‍යතාවය',
    meaning_ta: 'செயல்பாட்டுத் தேவை',
    explanation: 'Specification describing a specific behavior, service, or function a software system must perform.',
  },
  {
    term_en: 'Non-Functional Requirement',
    meaning_si: 'ක්‍රියාකාරී නොවන අවශ්‍යතාවය',
    meaning_ta: 'செயல்பாடற்ற தேவை',
    explanation: 'Quality attribute or constraint on a system, such as security, performance, reliability, or usability.',
  },
  {
    term_en: 'Software Architecture',
    meaning_si: 'මෘදුකාංග ගෘහ නිර්මාණ ශිල්පය',
    meaning_ta: 'மென்பொருள் கட்டமைப்பு',
    explanation: 'High-level structural organization of software components, their relationships, and design principles.',
  },
  {
    term_en: 'Verification',
    meaning_si: 'සත්‍යාපනය',
    meaning_ta: 'சரிபார்த்தல்',
    explanation: "Checking whether software conforms to its technical specification ('Are we building the product right?').",
  },
  {
    term_en: 'Validation',
    meaning_si: 'වලංගුකරණය',
    meaning_ta: 'உறுதிப்படுத்தல்',
    explanation: "Checking whether software meets real user needs ('Are we building the right product?').",
  },
  {
    term_en: 'Quality Assurance',
    meaning_si: 'තත්ත්ව සහතිකය',
    meaning_ta: 'தர உறுதிப்பாடு',
    explanation: 'Planned systematic activities ensuring software processes and products meet quality standards.',
  },
  {
    term_en: 'Maintainability',
    meaning_si: 'නඩත්තු කිරීමේ හැකියාව',
    meaning_ta: 'பராமரிப்புத் தன்மை',
    explanation: 'Ease with which software can be modified to fix defects, improve performance, or adapt to new needs.',
  },
  {
    term_en: 'Prototype',
    meaning_si: 'මූලාකෘතිය',
    meaning_ta: 'முன்மாதிரி (Prototype)',
    explanation: 'Early working model built to test design concepts and gather user feedback before full implementation.',
  },
  {
    term_en: 'Use Case',
    meaning_si: 'භාවිත අවස්ථාව',
    meaning_ta: 'பயன்பாட்டு நிலை',
    explanation: 'Description of how an actor interacts with a system to achieve a specific goal.',
  },
  {
    term_en: 'UML',
    meaning_si: 'ඒකාබද්ධ ආකෘතිකරණ භාෂාව',
    meaning_ta: 'ஒருங்கிணைந்த மாதிரியாக்க மொழி (UML)',
    explanation: 'Standardized visual modeling language used to specify, visualize, and document software systems.',
  },
  {
    term_en: 'Version Control',
    meaning_si: 'අනුවාද පාලනය',
    meaning_ta: 'பதிப்புக் கட்டுப்பாடு',
    explanation: 'System that tracks source code changes over time and supports team collaboration (e.g., Git).',
  },
  {
    term_en: 'Stakeholder',
    meaning_si: 'පාර්ශ්වකරු',
    meaning_ta: 'பங்குதாரர்',
    explanation: 'Any person or group (users, clients, developers, managers) affected by or involved in a project.',
  },
  {
    term_en: 'Modularity',
    meaning_si: 'මොඩියුලර් බව',
    meaning_ta: 'கூறுநிலை வடிவமைப்பு (Modularity)',
    explanation: 'Dividing a software system into independent, interchangeable components with clear interfaces.',
  },
  {
    term_en: 'Abstraction',
    meaning_si: 'වියුක්තකරණය',
    meaning_ta: 'அருவமாக்கல் (Abstraction)',
    explanation: 'Hiding complex internal implementation details while exposing only essential features.',
  },
  {
    term_en: 'Encapsulation',
    meaning_si: 'ආවරණීකරණය (Encapsulation)',
    meaning_ta: 'உறைப்பொதியாக்கம் (Encapsulation)',
    explanation: 'Bundling data and methods operating on that data within a single unit while restricting direct access.',
  },
  {
    term_en: 'Inheritance',
    meaning_si: 'උරුමය',
    meaning_ta: 'மரபுரிமம்',
    explanation: 'OOP mechanism allowing a class to acquire properties and behaviors from a parent class.',
  },
  {
    term_en: 'Polymorphism',
    meaning_si: 'බහුරූපතාව',
    meaning_ta: 'பல்லுருத்தோற்றம்',
    explanation: 'Ability of different classes to respond to the same interface or method call in class-specific ways.',
  },
  {
    term_en: 'Database Normalization',
    meaning_si: 'දත්ත සමුදාය සාමාන්‍යකරණය',
    meaning_ta: 'தரவுத்தள இயல்பாக்கம்',
    explanation: 'Organizing relational tables to reduce data redundancy and improve data integrity.',
  },
  {
    term_en: 'Normalization',
    meaning_si: 'සාමාන්‍යකරණය',
    meaning_ta: 'இயல்பாக்கம் (Normalization)',
    explanation: 'Structuring relational tables through normal forms (1NF, 2NF, 3NF) to prevent update anomalies.',
  },
  {
    term_en: 'Primary Key',
    meaning_si: 'ප්‍රාථමික යතුර',
    meaning_ta: 'முதன்மை விசை',
    explanation: 'Column or combination of columns that uniquely identifies every row in a relational database table.',
  },
  {
    term_en: 'Foreign Key',
    meaning_si: 'විදේශීය යතුර',
    meaning_ta: 'அயல் விசை',
    explanation: 'Attribute referencing the primary key of another table to enforce referential integrity.',
  },
  {
    term_en: 'Data Redundancy',
    meaning_si: 'දත්ත අතිරික්තතාව',
    meaning_ta: 'தரவு மிகைமை',
    explanation: 'Unnecessary duplication of identical data across multiple places in a database.',
  },
  {
    term_en: 'Redundancy',
    meaning_si: 'අතිරික්තතාව',
    meaning_ta: 'மிகைமை',
    explanation: 'Duplication of data or system components beyond what is strictly necessary.',
  },
  {
    term_en: 'Data Integrity',
    meaning_si: 'දත්ත අඛණ්ඩතාව',
    meaning_ta: 'தரவு ஒருமைப்பாடு',
    explanation: 'Accuracy, consistency, and reliability of data throughout its lifecycle.',
  },
  {
    term_en: 'Relational Database',
    meaning_si: 'සම්බන්ධතා දත්ත සමුදාය',
    meaning_ta: 'உறவுநிலைத் தரவுத்தளம்',
    explanation: 'Database storing structured data in linked tables (relations) of rows and columns.',
  },
  {
    term_en: 'SQL',
    meaning_si: 'ව්‍යුහගත විමසුම් භාෂාව',
    meaning_ta: 'கட்டமைக்கப்பட்ட வினவல் மொழி (SQL)',
    explanation: 'Standard programming language used to query, define, and manipulate relational databases.',
  },
  {
    term_en: 'Transaction',
    meaning_si: 'ගනුදෙනුව',
    meaning_ta: 'பரிவர்த்தனை (Transaction)',
    explanation: 'Logical unit of database work that executes completely or rolls back cleanly (ACID properties).',
  },
  {
    term_en: 'Algorithm',
    meaning_si: 'ඇල්ගොරිතමය',
    meaning_ta: 'படிமுறைத் தீர்வு (Algorithm)',
    explanation: 'Finite, unambiguous sequence of step-by-step instructions to solve a computational problem.',
  },
  {
    term_en: 'Data Structure',
    meaning_si: 'දත්ත ව්‍යුහය',
    meaning_ta: 'தரவுக் கட்டமைப்பு',
    explanation: 'Specialized format for organizing, storing, and accessing data efficiently in memory.',
  },
  {
    term_en: 'Binary Tree',
    meaning_si: 'ද්විමය ගස',
    meaning_ta: 'இரும மரம் (Binary Tree)',
    explanation: 'Hierarchical tree data structure in which each node has at most two children.',
  },
  {
    term_en: 'Recursion',
    meaning_si: 'පුනරාවර්තනය',
    meaning_ta: 'மீள்சுருள் (Recursion)',
    explanation: 'Technique where a function solves a problem by calling itself on smaller subproblems.',
  },
  {
    term_en: 'Operating System',
    meaning_si: 'මෙහෙයුම් පද්ධතිය',
    meaning_ta: 'இயக்க முறைமை',
    explanation: 'System software managing computer hardware, memory, processes, and user applications.',
  },
  {
    term_en: 'Process Scheduling',
    meaning_si: 'ක්‍රියාවලි කාලසටහන්ගත කිරීම',
    meaning_ta: 'செயல்முறை திட்டமிடல்',
    explanation: 'OS mechanism deciding which ready process gets CPU execution time and in what order.',
  },
  {
    term_en: 'Deadlock',
    meaning_si: 'අවහිරතාව (Deadlock)',
    meaning_ta: 'முடக்கம் (Deadlock)',
    explanation: 'State where two or more processes wait indefinitely for resources held by one another.',
  },
  {
    term_en: 'Virtual Memory',
    meaning_si: 'අතථ්‍ය මතකය',
    meaning_ta: 'மெய்நிகர் நினைவகம்',
    explanation: 'Memory management technique extending physical RAM using disk storage via paging.',
  },
  {
    term_en: 'OSI Model',
    meaning_si: 'OSI ස්තර ආකෘතිය',
    meaning_ta: 'OSI பிணைய அடுக்கு மாதிரி',
    explanation: 'Seven-layer conceptual framework standardizing how network protocols communicate.',
  },
  {
    term_en: 'HTTP',
    meaning_si: 'අධිපෙළ හුවමාරු ප්‍රොටෝකෝලය',
    meaning_ta: 'மீயுரை பரிமாற்ற நெறிமுறை (HTTP)',
    explanation: 'Application-layer request-response protocol powering communication on the World Wide Web.',
  },
  {
    term_en: 'REST',
    meaning_si: 'RESTful වෙබ් සේවා ගෘහ නිර්මාණය',
    meaning_ta: 'REST கட்டமைப்பு பாணி',
    explanation: 'Stateless architectural style for designing networked APIs over standard HTTP methods.',
  },
  {
    term_en: 'API',
    meaning_si: 'යෙදුම් ක්‍රමලේඛන අතුරුමුහුණත',
    meaning_ta: 'பயன்பாட்டு நிரலாக்க இடைமுகம் (API)',
    explanation: 'Defined contract enabling different software components or services to communicate cleanly.',
  },
  {
    term_en: 'Authentication',
    meaning_si: 'සත්‍යාපනය / අනන්‍යතා තහවුරු කිරීම',
    meaning_ta: 'அங்கீகார சரிபார்ப்பு',
    explanation: 'Verifying the identity of a user or system before granting access.',
  },
  {
    term_en: 'Encryption',
    meaning_si: 'සංකේතාංකනය',
    meaning_ta: 'மறையாக்கம்',
    explanation: 'Converting readable plaintext into unreadable ciphertext to protect confidentiality.',
  },
  {
    term_en: 'Debugging',
    meaning_si: 'දෝෂ නිරාකරණය',
    meaning_ta: 'பிழை திருத்தம்',
    explanation: 'Locating, analyzing, and fixing errors or unexpected behaviors in software code.',
  },
  {
    term_en: 'Testing',
    meaning_si: 'මෘදුකාංග පරීක්ෂාව',
    meaning_ta: 'மென்பொருள் சோதனை',
    explanation: 'Executing software under controlled conditions to detect defects and verify requirements.',
  },
];

export const NON_TECHNICAL_STOPWORDS = new Set([
  'chapter',
  'lecture',
  'slide',
  'slides',
  'unit',
  'module',
  'section',
  'page',
  'week',
  'part',
  'topic',
  'introduction',
  'introduction to',
  'overview',
  'summary',
  'conclusion',
  'university',
  'faculty',
  'department',
  'dept',
  'course',
  'course code',
  'course title',
  'credit value',
  'subject',
  'semester',
  'lecturer',
  'probationary',
  'professor',
  'instructor',
  'student',
  'students',
  'assignment',
  'exam',
  'intended learning',
  'learning outcomes',
  'vavuniya',
  'colombo',
  'moratuwa',
  'peradeniya',
  'the',
  'this',
  'that',
]);

const PLACEHOLDER_PATTERNS = ['විෂය පදය', 'தொழில்நுட்பச் சொல்', 'placeholder', 'n/a', 'unknown'];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isValidTechnicalTerm(
  term: string,
  meaningSi = '',
  meaningTa = '',
): boolean {
  const cleaned = term.replace(/\s+/g, ' ').trim();
  if (cleaned.length < 2) return false;
  const lower = cleaned.toLowerCase();
  if (NON_TECHNICAL_STOPWORDS.has(lower)) return false;
  if (/^[a-z]{2,6}\s*\d{3,4}[a-z]?$/.test(lower)) return false;
  if (/^(chapter|lecture|unit|week|slide|part|section)\b/.test(lower)) return false;
  if (/\s(to|of|in|for|and|the)$/.test(lower)) return false;
  if (/^(dr|prof|mr|mrs|ms|miss|rev|eng)\.?\s+/.test(lower)) return false;

  const combinedMeanings = `${meaningSi} ${meaningTa}`.toLowerCase();
  if (PLACEHOLDER_PATTERNS.some((p) => combinedMeanings.includes(p))) {
    return false;
  }
  return true;
}

export function extractGroundedGlossaryTerms(text: string, maxTerms = 8): GlossaryEntry[] {
  const candidates: Array<{ start: number; len: number; entry: GlossaryEntry }> = [];
  const occupiedSpans: Array<[number, number]> = [];
  const sortedKb = [...TECHNICAL_GLOSSARY_KB].sort(
    (a, b) => b.term_en.length - a.term_en.length,
  );

  for (const entry of sortedKb) {
    const regex = new RegExp(`\\b${escapeRegExp(entry.term_en)}\\b`, 'i');
    const match = regex.exec(text);
    if (!match) continue;
    const start = match.index;
    const end = start + match[0].length;
    if (occupiedSpans.some(([s, e]) => s <= start && end <= e)) {
      continue;
    }
    occupiedSpans.push([start, end]);
    candidates.push({ start, len: entry.term_en.length, entry: { ...entry } });
  }

  candidates.sort((a, b) => a.start - b.start || b.len - a.len);
  return candidates.slice(0, maxTerms).map((c) => c.entry);
}

function isTermGroundedInSource(term: string, sourceText: string): boolean {
  if (!sourceText) return true;
  const srcLower = sourceText.toLowerCase();
  const termLower = term.trim().toLowerCase();
  if (srcLower.includes(termLower)) return true;

  const parenMatch = /^(.+?)\s*\(([^)]+)\)$/.exec(termLower);
  if (parenMatch) {
    const mainPart = parenMatch[1].trim();
    const acronym = parenMatch[2].trim();
    if (
      srcLower.includes(mainPart) ||
      (acronym.length >= 2 && new RegExp(`\\b${escapeRegExp(acronym)}\\b`).test(srcLower))
    ) {
      return true;
    }
  }

  const sigWords = (termLower.match(/[a-z0-9]+/g) || []).filter((w) => w.length >= 4);
  if (sigWords.length > 0 && sigWords.every((w) => srcLower.includes(w))) {
    return true;
  }
  return false;
}

export function filterGlossaryItems(
  items: Array<Record<string, unknown>>,
  sourceText?: string | null,
  enforceSourceGrounding = false,
): GlossaryEntry[] {
  const clean: GlossaryEntry[] = [];
  const seen = new Set<string>();

  for (const item of items) {
    const term = String(item?.term_en ?? '').trim();
    const si = String(item?.meaning_si ?? '').trim();
    const ta = String(item?.meaning_ta ?? '').trim();
    const exp = String(item?.explanation ?? '').trim();
    if (!term || !si || !ta) continue;
    if (!isValidTechnicalTerm(term, si, ta)) continue;
    if (enforceSourceGrounding && sourceText && !isTermGroundedInSource(term, sourceText)) {
      continue;
    }
    const key = term.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push({
      term_en: term,
      meaning_si: si,
      meaning_ta: ta,
      explanation: exp,
    });
  }
  return clean;
}
