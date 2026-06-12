// ─── API Trace ─────────────────────────────────────────────────────────────────
// Represents a single Conductor REST call, returned by every BFF route handler
// alongside the data payload. The ApiConsole UI component renders these.

export type ApiTrace = {
  id: string;
  timestamp: number;
  label: string;          // e.g. "POST human/tasks/search"
  method: string;
  url: string;            // full Conductor URL (no secret in it)
  requestBody: unknown;
  requestHeaders: Record<string, string>; // token truncated for display
  status: number;
  responseBody: unknown;
  durationMs: number;
  curl: string;           // copy-pasteable curl command with live JWT
};

// ─── Conductor Human Task ──────────────────────────────────────────────────────

export type TaskUser = {
  userType: string; // CONDUCTOR_USER | EXTERNAL_USER
  user: string;
};

export type FullTemplate = {
  name: string;
  version: number;
  jsonSchema: unknown;   // JSON Schema draft-07
  templateUI: unknown;   // JSONForms uischema (VerticalLayout / HorizontalLayout / Control)
  createTime?: number;
  updateTime?: number;
};

export type HumanTask = {
  taskId: string;
  state: string;          // PENDING | ASSIGNED | IN_PROGRESS | COMPLETED | TIMED_OUT | DELETED
  displayName?: string;
  definitionName?: string;
  workflowId?: string;
  workflowName?: string;
  taskRefName?: string;
  assignee?: TaskUser | null;
  claimant?: TaskUser | null;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  createdOn?: number;
  updatedOn?: number;
  humanTaskDef?: {
    userFormTemplate?: { name: string; version: number };
    fullTemplate?: FullTemplate;
  };
};

export type HumanTaskSearchResult = {
  totalHits: number;
  results: HumanTask[];
  hits?: number;
  start?: number;
};

// ─── BFF route response wrappers ───────────────────────────────────────────────

export type BffSuccess<T> = { data: T; trace: ApiTrace };
export type BffError    = { error: string; trace: ApiTrace | null };
