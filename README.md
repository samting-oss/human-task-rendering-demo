# Orkes Human Task Demo

A Next.js app that generically renders and completes [Orkes Conductor](https://orkes.io) Human Tasks directly from a browser. Built as a developer integration reference — every Conductor REST call is displayed in a live API console so you can see exactly how to wire this into your own UX.

![Human Task Inbox](https://placehold.co/800x400/0f172a/94a3b8?text=Human+Task+Demo)

## What it does

| Feature | Detail |
|---|---|
| **Inbox** | Polls `POST /human/tasks/search` (ADMIN scope) every 5 s — shows all open tasks on your cluster with a live indicator |
| **Generic form renderer** | Opens any task with `withTemplate=true`, feeds the returned `jsonSchema` + `templateUI` into [JSONForms](https://jsonforms.io) — renders _any_ custom User Form without code changes |
| **Claim & Complete** | Claim via the external-user endpoint, submit form output via `POST /human/tasks/{id}/update?complete=true` — resumes the workflow |
| **API Console** | Docked at the bottom of every page — shows each Conductor call's method, URL, request/response JSON, duration, and a copy-pasteable `curl` command |
| **Settings UI** | Set your Conductor URL, Key ID, and Key Secret in the browser at `/settings` — saved to a local `conductor.config.json` file, takes effect immediately with no restart |

## Requirements

- **Node.js 18+** — check with `node -v`
- An **Orkes Conductor** cluster with at least one running workflow that has a `HUMAN` task

## Quick start

```bash
git clone <repo-url>
cd human-task-demo
npm install
npm run dev
```

Open [http://localhost:3000/settings](http://localhost:3000/settings) and enter your Conductor connection details:

| Field | Where to find it |
|---|---|
| **Server URL** | Your cluster URL + `/api`, e.g. `https://your-cluster.orkesconductor.io/api` |
| **Key ID** | Orkes UI → Access Control → Applications → your app → Access Keys |
| **Key Secret** | Shown once when the key is created — copy it then |

Click **Test Connection** to verify, then **Save to Config File**. Navigate to [http://localhost:3000](http://localhost:3000) — the inbox polls immediately.

> The app needs an application key with **Human Task execute** permission on your cluster.

## Seeing the integration in action

1. In the Orkes UI, create a **User Form** template (e.g. an Approval form with a dropdown and a comments field).
2. Create a workflow with a `HUMAN` task referencing that form, and start an execution.
3. The task appears in the inbox within 5 seconds.
4. Click the task — the form renders generically from the template definition.
5. Expand the **API Console** dock at the bottom to see every Conductor REST call in real time.
6. Fill in the form and click **Submit & Complete Task** — the workflow resumes.

## Project structure

```
src/
  app/
    api/
      config/          # GET/POST conductor.config.json; POST /test to validate credentials
      human/
        search/        # POST → Conductor human/tasks/search (ADMIN)
        tasks/[taskId]/
          route.ts     # GET  → human/tasks/{id}?withTemplate=true
          claim/       # POST → human/tasks/{id}/externalUser/{userId}
          complete/    # POST → human/tasks/{id}/update?complete=true
    settings/          # /settings page — credential configuration UI
    tasks/[taskId]/    # Task detail page with JSONForms renderer
    page.tsx           # Inbox page with polling
  components/
    ApiConsole.tsx     # Docked API call log
    TaskForm.tsx       # Wrapper around JsonFormsRenderer (dynamic import, ssr:false)
    JsonFormsRenderer.tsx  # JSONForms + MUI — client-only
  lib/
    config.ts          # Reads conductor.config.json with env-var fallback
    conductor.ts       # Server-side Conductor client; builds ApiTrace on every call
    types.ts           # Shared TypeScript types
```

## Architecture

All Conductor calls go through Next.js **route handlers** — the browser never sees your Key Secret. The BFF layer mints and caches the JWT server-side, forwarding only the short-lived token (visible in the API console curl commands for developer reference).

```
Browser (React)
  │  fetch /api/*  →  returns { data, trace }
  ▼
Next.js route handlers  ←─ reads conductor.config.json / env vars
  │  X-Authorization: <jwt>
  ▼
Orkes Conductor  https://your-cluster.orkesconductor.io/api
```

## Configuration file

The Settings UI writes credentials to **`conductor.config.json`** at the project root. This file is gitignored — credentials are never committed. You can also set values via `.env.local` (copy `.env.example` to get started); the config file takes priority over env vars.

## License

MIT
