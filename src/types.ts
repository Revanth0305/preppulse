export type DSALanguage = 'Java' | 'Python';

export type NavTab =
  | 'today'
  | 'calendar'
  | 'coding'
  | 'revisions'
  | 'topics'
  | 'feedback'
  | 'analytics'
  | 'settings';

export type BlockStatus = 'pending' | 'completed' | 'partial' | 'skipped';

export type BlockType = 'dsa' | 'core' | 'log' | 'defense' | 'outreach' | 'revision' | 'planning';

export interface StudyBlock {
  id: string;
  order: number;
  timeRange: string;
  title: string;
  subtitle: string;
  type: BlockType;
  targetMinutes: number;
  actualMinutes: number;
  status: BlockStatus;
  confidence?: number; // 1-5
  pattern?: string;
  link?: string;
  notes?: string;
  rescheduledFrom?: string; // YYYY-MM-DD if moved here
  movedTo?: string; // YYYY-MM-DD if moved away
}

export interface NightlyLog {
  whatClicked: string;
  whatConfusedMe: string;
  tomorrowProblem: string;
  officeQuestion?: string;
  updatedAt?: string;
}

export interface StudyDay {
  id: string; // e.g., day-01 .. day-56
  dayNumber: number; // 1..56
  weekNumber: number; // 1..8
  dayOfWeek: string; // Monday..Sunday
  date: string; // YYYY-MM-DD (recomputed if startDate changes)
  theme: string;
  milestone?: string;
  isRestReviewDay: boolean;
  lateNightMode: boolean;
  blocks: StudyBlock[];
  nightlyLog: NightlyLog;
}

export type CodingTrack = 'DSA' | 'SQL' | 'Backend Drill' | 'System Design';
export type CodingPlatform = 'NeetCode 150' | 'LeetCode' | 'Striver A2Z' | 'SQLBolt' | 'LeetCode SQL 50' | 'Custom';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type Independence = 'Solved Cold' | 'Small Hint' | 'Read Solution';

export interface CodingAttempt {
  id: string;
  date: string; // YYYY-MM-DD
  independence: Independence;
  timeMinutes: number;
  confidence: number; // 1-5
  timeComplexity: string;
  spaceComplexity: string;
  mistakeOrTakeaway: string;
}

export interface CodingEntry {
  id: string;
  title: string;
  track: CodingTrack;
  platform: CodingPlatform;
  pattern: string;
  difficulty: Difficulty;
  link: string;
  weekNumber: number;
  dayDate: string; // YYYY-MM-DD last solved
  attempts: CodingAttempt[];
  nextRevisionDate: string; // YYYY-MM-DD
  revisionId?: string;
  createdAt: string;
  updatedAt: string;
}

export type RevisionSourceType = 'coding' | 'topic' | 'defense' | 'custom';

export interface RevisionHistoryEvent {
  date: string; // YYYY-MM-DD
  confidence: number;
  scheduledIntervalDays: number;
  wasOnTime: boolean;
  note?: string;
}

export interface RevisionItem {
  id: string;
  title: string;
  sourceType: RevisionSourceType;
  sourceId?: string;
  pattern: string;
  link?: string;
  confidence: number; // 1-5
  stage: number; // index into interval array for current confidence tier
  intervalDays: number;
  nextDueDate: string; // YYYY-MM-DD
  lastReviewedDate: string; // YYYY-MM-DD
  history: RevisionHistoryEvent[];
  notes?: string;
  createdAt: string;
}

export type TopicStatus = 'not_started' | 'reading' | 'practiced' | 'can_explain_cold';
export type TopicCategory = 'Java' | 'Python' | 'SQL' | 'Backend' | 'Audit' | 'System Design' | 'DSA';

export interface TopicItem {
  id: string;
  title: string;
  category: TopicCategory;
  weekNumber: number;
  status: TopicStatus;
  referenceUrl: string;
  referenceLabel: string;
  summaryNote: string;
  revisionId?: string;
  updatedAt?: string;
}

export interface DefenseChecklistQuestion {
  id: string;
  prompt: string;
  answer: string;
  ready: boolean;
}

export interface ProjectDefenseCard {
  id: 'fleetwise' | 'dermalens' | 'docuverify';
  name: string;
  tagline: string;
  targetWeek: number;
  auditFocus: string;
  recordedMemoDone: boolean;
  recordedMemoDate?: string;
  recordedMemoLink?: string;
  schemaDrawn: boolean;
  trickyBugStory: string;
  trickyBugReady: boolean;
  metricsPitch: string;
  metricsReady: boolean;
  questions: DefenseChecklistQuestion[];
}

export type FeedbackSource = 'Mentor' | 'Interviewer' | 'Senior Engineer' | 'Peer' | 'Self-Review';
export type FeedbackCategory = 'DSA' | 'Backend' | 'SQL' | 'Project Defense' | 'Resume' | 'Career';
export type FeedbackStatus = 'open' | 'in_progress' | 'applied';

export interface FeedbackEntry {
  id: string;
  source: FeedbackSource;
  sourceName?: string;
  date: string; // YYYY-MM-DD
  category: FeedbackCategory;
  note: string;
  actionStep: string;
  targetDate?: string;
  status: FeedbackStatus;
  linkedJobId?: string;
  pushedToCalendarDate?: string;
  createdAt: string;
}

export type JobChannel = 'Portal' | 'Referral' | 'Founder DM';
export type JobStatus = 'Applied' | 'Screening' | 'Round 1' | 'Round 2' | 'Offer' | 'Rejected';

export interface JobApplication {
  id: string;
  company: string;
  role: string;
  dateApplied: string; // YYYY-MM-DD
  channel: JobChannel;
  status: JobStatus;
  url?: string;
  interviewFeedback: string;
  copiedToFeedbackId?: string;
  createdAt: string;
}

export interface WeeklySnapshot {
  id: string;
  weekNumber: number;
  savedAt: string;
  plannedHours: number;
  actualHours: number;
  dsaCold: number;
  dsaHint: number;
  dsaSolution: number;
  sqlQueriesWritten: number;
  applicationsSent: number;
  slippedTopics: string[];
  focusNextWeek: string;
}

export interface AppSettings {
  startDate: string; // YYYY-MM-DD, default 2026-12-28
  dsaLanguage: DSALanguage;
  dailyTargetMinutes: number; // default 110 (50+50+10)
  weeklyTargetHours: number; // default 11
  studyStartTime: string; // HH:mm, default 21:30
  reminderTime: string; // HH:mm, default 21:25
  userName?: string;
}

export interface AppState {
  schemaVersion: number;
  settings: AppSettings;
  days: StudyDay[];
  codingEntries: CodingEntry[];
  revisionItems: RevisionItem[];
  topics: TopicItem[];
  projectDefenses: ProjectDefenseCard[];
  feedbackEntries: FeedbackEntry[];
  jobApplications: JobApplication[];
  weeklySnapshots: WeeklySnapshot[];
  lastUpdatedAt: string;
}
