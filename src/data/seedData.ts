import type {
  AppSettings,
  AppState,
  DSALanguage,
  ProjectDefenseCard,
  StudyBlock,
  StudyDay,
  TopicItem,
} from '../types';
import { addDaysISO, getDayOfWeekName } from '../utils/dates';

export const DEFAULT_START_DATE = '2026-12-28'; // Mon, Dec 28, 2026

export const DEFAULT_SETTINGS: AppSettings = {
  startDate: DEFAULT_START_DATE,
  dsaLanguage: 'Java',
  dailyTargetMinutes: 110, // 50 DSA + 50 Core + 10 Log (9:30–11:25 PM w/ 5m break)
  weeklyTargetHours: 11,
  studyStartTime: '21:30',
  reminderTime: '21:25',
  userName: 'Revanth',
};

interface WeekPlanSpec {
  weekNumber: number;
  theme: string;
  milestone?: { dayInWeek: number; label: string };
  dsa: {
    mon: { title: string; pattern: string; link: string };
    tue: { title: string; pattern: string; link: string };
    wed: { title: string; pattern: string; link: string };
    thu: { title: string; pattern: string; link: string };
    fri: { title: string; pattern: string; link: string };
  };
  coreMonJava: string;
  coreMonPython: string;
  coreTueSQL: string;
  coreWedBackend: string;
  coreThuAudit: string;
  coreFriBlank: string;
  satDefense: string;
  sunReview: string;
}

const WEEK_SPECS: WeekPlanSpec[] = [
  {
    weekNumber: 1,
    theme: 'Foundations & Zero-Friction Rhythm',
    dsa: {
      mon: { title: 'Contains Duplicate & Valid Anagram', pattern: 'Arrays & Hashing', link: 'https://neetcode.io/practice' },
      tue: { title: 'Two Sum (HashMap O(n) pass)', pattern: 'HashMap', link: 'https://neetcode.io/practice' },
      wed: { title: 'Group Anagrams', pattern: 'HashMap', link: 'https://neetcode.io/practice' },
      thu: { title: 'Top K Frequent Elements', pattern: 'Arrays & Hashing', link: 'https://neetcode.io/practice' },
      fri: { title: 'Product of Array Except Self (Prefix/Suffix)', pattern: 'Prefix Sum', link: 'https://neetcode.io/practice' },
    },
    coreMonJava: 'OOP pillars, equals() / hashCode() contract, HashMap internals & String pool',
    coreMonPython: 'Data model (__eq__, __hash__), dict internals, mutability & string interning',
    coreTueSQL: 'SELECT, WHERE, ORDER BY, COALESCE, CASE WHEN & SQLBolt lessons 1–6',
    coreWedBackend: 'REST principles, HTTP methods & status codes (400/401/403/404/409/500)',
    coreThuAudit: 'FleetWise Auth & Security flow: JWT parsing, tenant_id isolation & filters',
    coreFriBlank: 'Blank-editor rep: write 1 validated Spring REST endpoint or 2 SQL filtering queries',
    satDefense: 'FleetWise (Part 1): record 3-min voice memo on architecture + auth flow',
    sunReview: 'Re-solve 2 missed Week 1 DSA problems cold & queue Week 2 problems',
  },
  {
    weekNumber: 2,
    theme: 'Foundations Check & Joins Mastery',
    milestone: { dayInWeek: 7, label: 'Milestone: Foundations Check' },
    dsa: {
      mon: { title: 'Valid Palindrome & Longest Common Prefix', pattern: 'Strings', link: 'https://neetcode.io/practice' },
      tue: { title: 'Longest Consecutive Sequence', pattern: 'HashSet', link: 'https://neetcode.io/practice' },
      wed: { title: 'Subarray Sum Equals K (Prefix Sum + Map)', pattern: 'Prefix Sum', link: 'https://neetcode.io/practice' },
      thu: { title: 'Encode & Decode Strings', pattern: 'Strings', link: 'https://neetcode.io/practice' },
      fri: { title: 'Sorting basics + Merge Intervals intro', pattern: 'Sorting', link: 'https://neetcode.io/practice' },
    },
    coreMonJava: 'Immutability, ArrayList vs LinkedList, Collections hierarchy & Iterator fail-fast',
    coreMonPython: 'Tuples vs lists, sets, comprehensions, iterators & generators',
    coreTueSQL: 'GROUP BY, HAVING, INNER / LEFT / SELF joins & SQLBolt completion',
    coreWedBackend: 'JSON serialization, Maven/Gradle lifecycle, env vars & 12-factor config',
    coreThuAudit: 'FleetWise rotating HttpOnly refresh cookies & token revocation checks',
    coreFriBlank: 'Blank-editor rep: write 3 JOIN/GROUP BY queries + re-solve hardest Week 2 DSA',
    satDefense: 'FleetWise (Part 2): record 3-min memo covering multi-tenancy & tricky bug story',
    sunReview: 'Foundations Check: re-solve 2–3 missed W1–W2 problems cold & pick Week 3 list',
  },
  {
    weekNumber: 3,
    theme: 'Two Pointers, Sliding Window & SQL Depth',
    dsa: {
      mon: { title: 'Two Sum II & 3Sum', pattern: 'Two Pointers', link: 'https://neetcode.io/practice' },
      tue: { title: 'Container With Most Water', pattern: 'Two Pointers', link: 'https://neetcode.io/practice' },
      wed: { title: 'Best Time to Buy and Sell Stock', pattern: 'Sliding Window', link: 'https://neetcode.io/practice' },
      thu: { title: 'Longest Substring Without Repeating Characters', pattern: 'Sliding Window', link: 'https://neetcode.io/practice' },
      fri: { title: 'Longest Repeating Character Replacement', pattern: 'Sliding Window', link: 'https://neetcode.io/practice' },
    },
    coreMonJava: 'Generics (bounds, type erasure), Lambdas & Java Streams pipeline',
    coreMonPython: 'Type hints, functools, higher-order functions, lambda & decorators',
    coreTueSQL: 'Subqueries vs CTEs & Window Functions (ROW_NUMBER, RANK, DENSE_RANK)',
    coreWedBackend: 'Spring request lifecycle, IoC/DI bean scopes & @Transactional rollback rules',
    coreThuAudit: 'FleetWise OperationsConcurrencyApiTests — trace UUID-ordered locking line by line',
    coreFriBlank: 'Blank-editor rep: write 2 Window Function queries from scratch (LAG/LEAD)',
    satDefense: 'FleetWise Concurrency Defense: explain deadlock prevention out loud in 3 min',
    sunReview: 'Re-solve 2–3 missed Two Pointer / Sliding Window problems cold',
  },
  {
    weekNumber: 4,
    theme: 'Stacks, Binary Search, DB Locks & Ledger Audit',
    milestone: { dayInWeek: 7, label: 'Milestone: DB Locks & FleetWise Audit Complete' },
    dsa: {
      mon: { title: 'Valid Parentheses & Min Stack', pattern: 'Stack', link: 'https://neetcode.io/practice' },
      tue: { title: 'Daily Temperatures', pattern: 'Monotonic Stack', link: 'https://neetcode.io/practice' },
      wed: { title: 'Binary Search & Search in Rotated Sorted Array', pattern: 'Binary Search', link: 'https://neetcode.io/practice' },
      thu: { title: 'Koko Eating Bananas (Binary Search on Answer)', pattern: 'Binary Search', link: 'https://neetcode.io/practice' },
      fri: { title: 'Find Minimum in Rotated Sorted Array', pattern: 'Binary Search', link: 'https://neetcode.io/practice' },
    },
    coreMonJava: 'Checked vs unchecked exceptions, Optional, Comparable vs Comparator',
    coreMonPython: 'Exception hierarchy, dataclasses, custom sorting keys & context managers',
    coreTueSQL: 'LAG/LEAD, B-Tree indexes, EXPLAIN ANALYZE, ACID, isolation levels & deadlocks',
    coreWedBackend: 'PESSIMISTIC_WRITE vs OPTIMISTIC locking, Idempotency-Key & JPA N+1 problem',
    coreThuAudit: 'FleetWise Double-Entry Ledger: BIGINT paise, reversals & period locks',
    coreFriBlank: 'Blank-editor rep: transactional idempotent transfer endpoint from scratch',
    satDefense: 'Full FleetWise 3-min defense memo (auth + locking + ledger + metrics)',
    sunReview: 'W4 Check: re-solve missed Stack/BS problems cold & queue Week 5 Trees/Lists',
  },
  {
    weekNumber: 5,
    theme: 'Linked Lists, Trees & Concurrency Basics',
    dsa: {
      mon: { title: 'Reverse Linked List & Merge Two Sorted Lists', pattern: 'Linked Lists', link: 'https://neetcode.io/practice' },
      tue: { title: 'Linked List Cycle & Remove Nth Node From End', pattern: 'Linked Lists', link: 'https://neetcode.io/practice' },
      wed: { title: 'Invert Binary Tree & Maximum Depth of Binary Tree', pattern: 'Trees', link: 'https://neetcode.io/practice' },
      thu: { title: 'Diameter of Binary Tree & Balanced Binary Tree', pattern: 'Trees', link: 'https://neetcode.io/practice' },
      fri: { title: 'Binary Tree Level Order Traversal (BFS)', pattern: 'Trees', link: 'https://neetcode.io/practice' },
    },
    coreMonJava: 'Multithreading basics: Thread, ExecutorService, synchronized & volatile',
    coreMonPython: 'GIL reality, threading vs multiprocessing, asyncio event loop basics',
    coreTueSQL: 'Schema normalization (1NF–3NF) & composite index leftmost-prefix rule',
    coreWedBackend: 'Caching basics (LRU, TTL, invalidation), CORS, CSRF & rate limiting',
    coreThuAudit: 'DermaLens AI: lesion-grouped StratifiedGroupKFold & Focal Loss pipeline',
    coreFriBlank: 'Blank-editor rep: build a normalized 3NF schema + 2 composite indexes on paper',
    satDefense: 'DermaLens AI: record 3-min memo covering leakage prevention & Focal Loss',
    sunReview: 'Re-solve 2–3 missed Linked List / Tree traversal problems cold',
  },
  {
    weekNumber: 6,
    theme: 'BST, Heaps, Docker & DermaLens/DocuVerify Defense',
    milestone: { dayInWeek: 7, label: 'Milestone: DermaLens/DocuVerify Defense Ready' },
    dsa: {
      mon: { title: 'Validate BST & Lowest Common Ancestor of BST', pattern: 'Trees', link: 'https://neetcode.io/practice' },
      tue: { title: 'Kth Smallest Element in a BST', pattern: 'Trees', link: 'https://neetcode.io/practice' },
      wed: { title: 'Kth Largest Element in a Stream', pattern: 'Heaps / PQ', link: 'https://neetcode.io/practice' },
      thu: { title: 'K Closest Points to Origin', pattern: 'Heaps / PQ', link: 'https://neetcode.io/practice' },
      fri: { title: 'Task Scheduler or Last Stone Weight', pattern: 'Heaps / PQ', link: 'https://neetcode.io/practice' },
    },
    coreMonJava: 'Race conditions, atomic classes, JVM memory (Stack vs Heap) & GC basics',
    coreMonPython: 'Memory management (ref counting + cyclic GC), slots & async race conditions',
    coreTueSQL: 'Flyway migrations, soft vs hard delete, BYTEA vs S3 object storage trade-offs',
    coreWedBackend: 'Docker multi-stage builds, image layers & GitHub Actions CI/CD pipelines',
    coreThuAudit: 'DocuVerify IDP: OpenCV preprocessing (36.7% → 90.6%), Mod-36 GSTIN & RapidFuzz dedup',
    coreFriBlank: 'Blank-editor rep: write a multi-stage Dockerfile + simple CI test workflow cold',
    satDefense: 'DocuVerify IDP: record 3-min memo + compare DermaLens ONNX parity & Grad-CAM',
    sunReview: 'W6 Check: confirm both ML/OCR defense memos feel crisp & queue Week 7',
  },
  {
    weekNumber: 7,
    theme: 'Backtracking, Graphs & System Design Drills',
    dsa: {
      mon: { title: 'Subsets & Permutations', pattern: 'Backtracking', link: 'https://neetcode.io/practice' },
      tue: { title: 'Combination Sum', pattern: 'Backtracking', link: 'https://neetcode.io/practice' },
      wed: { title: 'Number of Islands (BFS/DFS)', pattern: 'Graphs', link: 'https://neetcode.io/practice' },
      thu: { title: 'Clone Graph & Rotting Oranges', pattern: 'Graphs', link: 'https://neetcode.io/practice' },
      fri: { title: 'Course Schedule (Topological Sort)', pattern: 'Graphs', link: 'https://neetcode.io/practice' },
    },
    coreMonJava: 'System Design #1: URL Shortener (base62, read-heavy cache, schema, failure modes)',
    coreMonPython: 'System Design #1: URL Shortener (base62, read-heavy cache, schema, failure modes)',
    coreTueSQL: 'System Design #2: Rate Limiter (Token Bucket, Redis atomic Lua, sliding window)',
    coreWedBackend: 'System Design #2 review: bottlenecks, distributed consistency & edge cases',
    coreThuAudit: 'Business Data Insights Dashboard: sqlparse AST validator (SQL injection defense)',
    coreFriBlank: 'Mock Round 2 Mini-Drill: 30m DSA + 20m SQL/Backend + 20m Project Defense',
    satDefense: 'Full Mock Round 2: record 20m project defense across top 2 projects',
    sunReview: 'Re-solve 2–3 missed Backtracking / Graph problems cold & prep final week',
  },
  {
    weekNumber: 8,
    theme: '1D DP, System Design & Full Mock Round 2 Ready',
    milestone: { dayInWeek: 7, label: 'Milestone: Full Mock Round 2 Ready' },
    dsa: {
      mon: { title: 'Union-Find: Number of Connected Components', pattern: 'Graphs', link: 'https://neetcode.io/practice' },
      tue: { title: 'Climbing Stairs & Min Cost Climbing Stairs', pattern: '1D DP', link: 'https://neetcode.io/practice' },
      wed: { title: 'House Robber & House Robber II', pattern: '1D DP', link: 'https://neetcode.io/practice' },
      thu: { title: 'Coin Change', pattern: '1D DP', link: 'https://neetcode.io/practice' },
      fri: { title: 'Longest Increasing Subsequence (or weakest missed)', pattern: '1D DP', link: 'https://neetcode.io/practice' },
    },
    coreMonJava: 'System Design #3: Notification Service (queues, retries, DLQ, idempotency)',
    coreMonPython: 'System Design #3: Notification Service (queues, retries, DLQ, idempotency)',
    coreTueSQL: 'System Design #4: Multi-Tenant Expense Tracker (tenant_id, ledger, indexes)',
    coreWedBackend: 'Final Architecture Review: draw bottlenecks, failure modes & scaling levers',
    coreThuAudit: 'TestPilot QA: SSRF guard, Playwright isolation & security checklist audit',
    coreFriBlank: 'Full Mock Round 2 Drill: 30m DSA + 20m SQL/Backend + 20m Defense (No AI)',
    satDefense: 'Final Mock Round 2 + double down on warm founder/EM outreach & live interviews',
    sunReview: '8-Week Retrospective: lock post-plan maintenance cadence & review metrics',
  },
];

function makeWeeknightBlocks(
  dayId: string,
  dsa: { title: string; pattern: string; link: string },
  coreLabel: string,
  coreSubtitle: string
): StudyBlock[] {
  return [
    {
      id: `${dayId}-b1`,
      order: 1,
      timeRange: '9:30 – 10:20 PM',
      title: `DSA: ${dsa.title}`,
      subtitle: `${dsa.pattern} · No AI · 25m struggle → 1 hint → complexity`,
      type: 'dsa',
      targetMinutes: 50,
      actualMinutes: 0,
      status: 'pending',
      pattern: dsa.pattern,
      link: dsa.link,
    },
    {
      id: `${dayId}-b2`,
      order: 2,
      timeRange: '10:25 – 11:15 PM',
      title: coreLabel,
      subtitle: coreSubtitle,
      type: 'core',
      targetMinutes: 50,
      actualMinutes: 0,
      status: 'pending',
    },
    {
      id: `${dayId}-b3`,
      order: 3,
      timeRange: '11:15 – 11:25 PM',
      title: '3-Line Nightly Log',
      subtitle: 'What clicked · What confused me · Tomorrow’s exact problem. Shut laptop.',
      type: 'log',
      targetMinutes: 10,
      actualMinutes: 0,
      status: 'pending',
    },
  ];
}

export function generateSeedDays(startDate: string, dsaLanguage: DSALanguage): StudyDay[] {
  const days: StudyDay[] = [];
  let dayNumber = 1;

  for (const spec of WEEK_SPECS) {
    for (let dayInWeek = 1; dayInWeek <= 7; dayInWeek++) {
      const date = addDaysISO(startDate, dayNumber - 1);
      const dayOfWeek = getDayOfWeekName(date);
      const dayId = `day-${String(dayNumber).padStart(2, '0')}`;
      const milestone =
        spec.milestone && spec.milestone.dayInWeek === dayInWeek
          ? spec.milestone.label
          : undefined;

      const coreMonTitle =
        spec.weekNumber >= 7
          ? 'System Design Drill'
          : dsaLanguage === 'Java'
            ? 'Java Core & OOP Internals'
            : 'Python Core & Internals';
      const coreMonSubtitle = dsaLanguage === 'Java' ? spec.coreMonJava : spec.coreMonPython;

      let blocks: StudyBlock[] = [];
      let isRestReviewDay = false;

      if (dayInWeek === 1) {
        blocks = makeWeeknightBlocks(dayId, spec.dsa.mon, coreMonTitle, coreMonSubtitle);
      } else if (dayInWeek === 2) {
        blocks = makeWeeknightBlocks(
          dayId,
          spec.dsa.tue,
          spec.weekNumber >= 7 ? 'System Design (Data & Limits)' : 'SQL & PostgreSQL Deep Dive',
          spec.coreTueSQL
        );
      } else if (dayInWeek === 3) {
        blocks = makeWeeknightBlocks(
          dayId,
          spec.dsa.wed,
          spec.weekNumber >= 7 ? 'System Design (Scale & Failures)' : 'Backend / Spring Boot / REST',
          spec.coreWedBackend
        );
      } else if (dayInWeek === 4) {
        blocks = makeWeeknightBlocks(dayId, spec.dsa.thu, 'Own-Code Deep Audit (No AI)', spec.coreThuAudit);
      } else if (dayInWeek === 5) {
        blocks = makeWeeknightBlocks(dayId, spec.dsa.fri, 'Blank-Editor Rep + Weak-Spot Fix', spec.coreFriBlank);
      } else if (dayInWeek === 6) {
        blocks = [
          {
            id: `${dayId}-b1`,
            order: 1,
            timeRange: '10:00 – 11:00 AM',
            title: 'Project Defense Out Loud',
            subtitle: spec.satDefense,
            type: 'defense',
            targetMinutes: 60,
            actualMinutes: 0,
            status: 'pending',
          },
          {
            id: `${dayId}-b2`,
            order: 2,
            timeRange: '11:00 – 12:00 PM',
            title: 'Targeted Job Applications & Outreach',
            subtitle: '10–15 curated roles + 3–5 short founder/EM DMs linking portfolio & FleetWise demo',
            type: 'outreach',
            targetMinutes: 60,
            actualMinutes: 0,
            status: 'pending',
          },
          {
            id: `${dayId}-b3`,
            order: 3,
            timeRange: '12:00 – 12:45 PM',
            title: 'Weekly Mini-Revision',
            subtitle: 'Review Mon–Fri 3-line notebook & clear overdue revision queue',
            type: 'revision',
            targetMinutes: 45,
            actualMinutes: 0,
            status: 'pending',
          },
        ];
      } else {
        isRestReviewDay = true;
        blocks = [
          {
            id: `${dayId}-b1`,
            order: 1,
            timeRange: '10:00 – 11:00 AM',
            title: 'Cold Re-Solve Missed DSA',
            subtitle: spec.sunReview,
            type: 'revision',
            targetMinutes: 60,
            actualMinutes: 0,
            status: 'pending',
          },
          {
            id: `${dayId}-b2`,
            order: 2,
            timeRange: '11:00 – 11:45 AM',
            title: 'Sunday Review & Next-Week Prep',
            subtitle: 'Track 3 golden numbers (DSA Cold, SQL Queries, Apps Sent) & lock Monday 9:30 PM problem',
            type: 'planning',
            targetMinutes: 45,
            actualMinutes: 0,
            status: 'pending',
          },
        ];
      }

      days.push({
        id: dayId,
        dayNumber,
        weekNumber: spec.weekNumber,
        dayOfWeek,
        date,
        theme:
          dayInWeek === 7
            ? `Rest & Sunday Review (W${spec.weekNumber})`
            : dayInWeek === 6
              ? `Defense & Outreach (W${spec.weekNumber})`
              : spec.theme,
        milestone,
        isRestReviewDay,
        lateNightMode: false,
        blocks,
        nightlyLog: {
          whatClicked: '',
          whatConfusedMe: '',
          tomorrowProblem: '',
          officeQuestion: '',
        },
      });

      dayNumber += 1;
    }
  }

  return days;
}

export function generateSeedTopics(dsaLanguage: DSALanguage): TopicItem[] {
  const langCat = dsaLanguage === 'Java' ? 'Java' : 'Python';
  const langItems: Array<[number, string, string, string]> =
    dsaLanguage === 'Java'
      ? [
          [1, 'OOP Pillars, equals()/hashCode() & String Pool', 'https://www.baeldung.com/java-equals-hashcode-contracts', 'Baeldung'],
          [1, 'HashMap Internals (Buckets, Collisions, Resize)', 'https://www.baeldung.com/java-hashmap', 'Baeldung'],
          [2, 'Immutability, ArrayList vs LinkedList & Collections Hierarchy', 'https://www.baeldung.com/java-arraylist-linkedlist', 'Baeldung'],
          [3, 'Generics, Lambdas & Streams API', 'https://www.baeldung.com/java-8-streams', 'Baeldung'],
          [4, 'Checked vs Unchecked Exceptions, Optional & Comparator', 'https://www.baeldung.com/java-optional', 'Baeldung'],
          [5, 'Multithreading: Thread, ExecutorService, synchronized & volatile', 'https://www.baeldung.com/java-concurrency', 'Baeldung'],
          [6, 'JVM Memory (Stack vs Heap), GC Basics & Race Conditions', 'https://www.baeldung.com/jvm-garbage-collectors', 'Baeldung'],
        ]
      : [
          [1, 'Data Model (__eq__, __hash__), dict Internals & Mutability', 'https://docs.python.org/3/reference/datamodel.html', 'Python Docs'],
          [2, 'Lists, Tuples, Sets, Iterators & Generators', 'https://docs.python.org/3/tutorial/datastructures.html', 'Python Docs'],
          [3, 'Type Hints, Higher-Order Functions & Decorators', 'https://docs.python.org/3/library/typing.html', 'Python Docs'],
          [4, 'Exceptions, dataclasses & Context Managers', 'https://docs.python.org/3/library/dataclasses.html', 'Python Docs'],
          [5, 'GIL, threading vs multiprocessing & asyncio Basics', 'https://docs.python.org/3/library/asyncio.html', 'Python Docs'],
          [6, 'Memory Management, Cyclic GC & Async Race Conditions', 'https://docs.python.org/3/library/gc.html', 'Python Docs'],
        ];

  const topics: TopicItem[] = [];
  let idx = 1;
  const push = (
    weekNumber: number,
    category: TopicItem['category'],
    title: string,
    referenceUrl: string,
    referenceLabel: string
  ) => {
    topics.push({
      id: `topic-${String(idx++).padStart(2, '0')}`,
      weekNumber,
      category,
      title,
      status: 'not_started',
      referenceUrl,
      referenceLabel,
      summaryNote: '',
    });
  };

  for (const [w, title, url, label] of langItems) {
    push(w, langCat, title, url, label);
  }

  // SQL & PostgreSQL
  push(1, 'SQL', 'SELECT, WHERE, ORDER BY, COALESCE & CASE WHEN', 'https://sqlbolt.com/', 'SQLBolt');
  push(2, 'SQL', 'GROUP BY, HAVING & INNER / LEFT / SELF Joins', 'https://leetcode.com/studyplan/top-sql-50/', 'LeetCode SQL 50');
  push(3, 'SQL', 'Subqueries vs CTEs & Window Functions (ROW_NUMBER, RANK, LAG/LEAD)', 'https://leetcode.com/studyplan/top-sql-50/', 'LeetCode SQL 50');
  push(4, 'SQL', 'B-Tree Indexes, EXPLAIN ANALYZE, ACID & Isolation Levels', 'https://www.postgresql.org/docs/current/mvcc-intro.html', 'PostgreSQL Docs');
  push(4, 'SQL', 'SELECT ... FOR UPDATE, Row Locks & Deadlocks', 'https://www.postgresql.org/docs/current/explicit-locking.html', 'PostgreSQL Docs');
  push(5, 'SQL', 'Schema Normalization (1NF–3NF) & Composite Index Column Order', 'https://www.postgresql.org/docs/current/indexes-multicolumn.html', 'PostgreSQL Docs');
  push(6, 'SQL', 'Flyway Migrations, Soft vs Hard Delete & BYTEA vs S3 Trade-offs', 'https://www.postgresql.org/docs/current/datatype-binary.html', 'PostgreSQL Docs');

  // Backend / Spring Boot / Security / Infra
  push(1, 'Backend', 'REST Principles, HTTP Methods & Status Codes (400/401/403/404/409/500)', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status', 'MDN HTTP');
  push(2, 'Backend', 'JSON Serialization, Maven/Gradle Basics & Env Vars', 'https://spring.io/guides', 'Spring Guides');
  push(3, 'Backend', 'Spring Request Lifecycle, IoC/DI & JWT + HttpOnly Refresh Cookies', 'https://spring.io/projects/spring-security', 'Spring Security');
  push(4, 'Backend', '@Transactional Rollback Rules, PESSIMISTIC vs OPTIMISTIC Locking & Idempotency-Key', 'https://docs.spring.io/spring-framework/reference/data-access/transaction.html', 'Spring Tx');
  push(4, 'Backend', 'JPA Lazy vs Eager Loading & Solving the N+1 Problem', 'https://www.baeldung.com/spring-hibernate-n1-problem', 'Baeldung');
  push(5, 'Backend', 'Caching Basics (LRU, TTL, Invalidation), CORS, CSRF & Rate Limiting', 'https://github.com/donnemartin/system-design-primer', 'System Design Primer');
  push(6, 'Backend', 'Docker Multi-Stage Builds, Image Layers & GitHub Actions CI/CD', 'https://docs.docker.com/build/building/multi-stage/', 'Docker Docs');

  // Own-Code Audits
  push(1, 'Audit', 'FleetWise Auth & Security Flow (JWT, tenant_id, rotating refresh cookies)', '', 'Local Repo');
  push(4, 'Audit', 'FleetWise OperationsConcurrencyApiTests (UUID-ordered locking & Double-Entry Ledger)', '', 'Local Repo');
  push(5, 'Audit', 'DermaLens AI (StratifiedGroupKFold, Focal Loss, ONNX parity, Grad-CAM)', '', 'Local Repo');
  push(6, 'Audit', 'DocuVerify IDP (OpenCV 36.7%→90.6%, Mod-36 GSTIN, RapidFuzz dedup)', '', 'Local Repo');
  push(7, 'Audit', 'Business Data Insights Dashboard (sqlparse AST validator)', '', 'Local Repo');
  push(8, 'Audit', 'TestPilot QA (SSRF guard, Playwright isolation)', '', 'Local Repo');

  // System Design (Weeks 7–8)
  push(7, 'System Design', 'URL Shortener (Base62, read/write ratio, cache, schema, failure modes)', 'https://github.com/donnemartin/system-design-primer', 'System Design Primer');
  push(7, 'System Design', 'Rate Limiter (Token Bucket / Sliding Window, distributed state)', 'https://github.com/donnemartin/system-design-primer', 'System Design Primer');
  push(8, 'System Design', 'Notification Service (async queues, retries, DLQ, idempotency)', 'https://github.com/donnemartin/system-design-primer', 'System Design Primer');
  push(8, 'System Design', 'Multi-Tenant Expense Tracker (tenant isolation, BIGINT ledger, indexes)', 'https://github.com/donnemartin/system-design-primer', 'System Design Primer');

  return topics;
}

export function generateSeedProjectDefenses(): ProjectDefenseCard[] {
  return [
    {
      id: 'fleetwise',
      name: 'FleetWise',
      tagline: 'Multi-tenant fleet & double-entry ledger backend (Java / Spring Boot / PostgreSQL)',
      targetWeek: 4,
      auditFocus: 'Auth/JWT, tenant_id isolation, UUID-ordered locking & double-entry BIGINT paise ledger',
      recordedMemoDone: false,
      schemaDrawn: false,
      trickyBugStory: '',
      trickyBugReady: false,
      metricsPitch: '',
      metricsReady: false,
      questions: [
        {
          id: 'fw-q1',
          prompt: 'Why rotating HttpOnly refresh cookies instead of storing tokens in localStorage?',
          answer: '',
          ready: false,
        },
        {
          id: 'fw-q2',
          prompt: 'Why UUID-ordered PESSIMISTIC_WRITE locking instead of optimistic locking here?',
          answer: '',
          ready: false,
        },
        {
          id: 'fw-q3',
          prompt: 'Why BIGINT paise with reversal entries instead of floating-point balances & UPDATEs?',
          answer: '',
          ready: false,
        },
        {
          id: 'fw-q4',
          prompt: 'How do you guarantee tenant_id isolation so one tenant can never read another’s rows?',
          answer: '',
          ready: false,
        },
      ],
    },
    {
      id: 'dermalens',
      name: 'DermaLens AI',
      tagline: 'Dermatology image classification pipeline (StratifiedGroupKFold, Focal Loss, ONNX, Grad-CAM)',
      targetWeek: 6,
      auditFocus: 'Lesion-grouped splitting, Focal Loss calibration, ONNX parity & Grad-CAM explainability',
      recordedMemoDone: false,
      schemaDrawn: false,
      trickyBugStory: '',
      trickyBugReady: false,
      metricsPitch: '',
      metricsReady: false,
      questions: [
        {
          id: 'dl-q1',
          prompt: 'Why lesion-grouped StratifiedGroupKFold instead of a standard random train/test split?',
          answer: '',
          ready: false,
        },
        {
          id: 'dl-q2',
          prompt: 'Why Focal Loss instead of plain Cross-Entropy on imbalanced classes?',
          answer: '',
          ready: false,
        },
        {
          id: 'dl-q3',
          prompt: 'How did you verify ONNX inference parity against PyTorch outputs?',
          answer: '',
          ready: false,
        },
        {
          id: 'dl-q4',
          prompt: 'What limitations does Grad-CAM have and how do you avoid overclaiming explainability?',
          answer: '',
          ready: false,
        },
      ],
    },
    {
      id: 'docuverify',
      name: 'DocuVerify IDP',
      tagline: 'Intelligent Document Processing (OpenCV preprocessing, Mod-36 GSTIN, RapidFuzz dedup)',
      targetWeek: 6,
      auditFocus: 'OpenCV preprocessing lift (36.7% → 90.6%), Mod-36 GSTIN checksum & fuzzy deduplication',
      recordedMemoDone: false,
      schemaDrawn: false,
      trickyBugStory: '',
      trickyBugReady: false,
      metricsPitch: '',
      metricsReady: false,
      questions: [
        {
          id: 'dv-q1',
          prompt: 'Which OpenCV preprocessing steps drove accuracy from 36.7% → 90.6%, and why?',
          answer: '',
          ready: false,
        },
        {
          id: 'dv-q2',
          prompt: 'Why Mod-36 checksum validation for GSTIN instead of just regex matching?',
          answer: '',
          ready: false,
        },
        {
          id: 'dv-q3',
          prompt: 'Why RapidFuzz deduplication instead of exact string matching or heavy embeddings?',
          answer: '',
          ready: false,
        },
        {
          id: 'dv-q4',
          prompt: 'How would you scale document uploads (object storage vs BYTEA, async workers)?',
          answer: '',
          ready: false,
        },
      ],
    },
  ];
}

export function createInitialState(
  startDate = DEFAULT_START_DATE,
  dsaLanguage: DSALanguage = 'Java'
): AppState {
  return {
    schemaVersion: 1,
    settings: {
      ...DEFAULT_SETTINGS,
      startDate,
      dsaLanguage,
    },
    days: generateSeedDays(startDate, dsaLanguage),
    codingEntries: [],
    revisionItems: [],
    topics: generateSeedTopics(dsaLanguage),
    projectDefenses: generateSeedProjectDefenses(),
    feedbackEntries: [],
    jobApplications: [],
    weeklySnapshots: [],
    lastUpdatedAt: new Date().toISOString(),
  };
}

/**
 * Re-date all 56 days when the user changes startDate in Settings,
 * preserving all logged notes, block statuses, and actual minutes.
 */
export function shiftDaysToStartDate(days: StudyDay[], newStartDate: string): StudyDay[] {
  return days.map((day) => {
    const newDate = addDaysISO(newStartDate, day.dayNumber - 1);
    return {
      ...day,
      date: newDate,
      dayOfWeek: getDayOfWeekName(newDate),
    };
  });
}

/**
 * Update pre-seeded Mon Deep Core titles/subtitles when switching Java <-> Python,
 * without touching completed/custom notes.
 */
export function updateDaysLanguage(days: StudyDay[], newLanguage: DSALanguage): StudyDay[] {
  const fresh = generateSeedDays(days[0]?.date || DEFAULT_START_DATE, newLanguage);
  const freshMap = new Map(fresh.map((d) => [d.id, d]));

  return days.map((day) => {
    const match = freshMap.get(day.id);
    if (!match || day.weekNumber >= 7 || day.dayOfWeek !== 'Monday') return day;
    const coreFresh = match.blocks.find((b) => b.type === 'core');
    if (!coreFresh) return day;

    return {
      ...day,
      blocks: day.blocks.map((b) =>
        b.type === 'core' && b.status === 'pending'
          ? { ...b, title: coreFresh.title, subtitle: coreFresh.subtitle }
          : b
      ),
    };
  });
}
