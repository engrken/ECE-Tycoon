import { writeFile } from "node:fs/promises";

const token = process.env.CIRCLE_TOKEN?.trim();
const projectSlug = process.env.CIRCLECI_PROJECT_SLUG || "circleci/6ik8HFaSaoQH7G6TdNcPVu/2ggpVWFcFqU83zkHiVC6cx";
const apiBase = "https://circleci.com/api";
const maxPipelines = 5;
const maxWorkflowsPerPipeline = 8;
const maxJobsPerWorkflow = 40;
const maxFailedJobsWithOutput = 5;

if (!token) {
  throw new Error(
    "CIRCLE_TOKEN is missing. Add a Read-scoped token to the CircleCI context named circleci-api-readonly."
  );
}

function redact(value) {
  let text = String(value ?? "");
  text = text.split(token).join("[REDACTED]");
  text = text.replace(
    /(authorization\s*[:=]\s*(?:bearer|basic)\s+)[^\s,;]+/gi,
    "$1[REDACTED]"
  );
  text = text.replace(
    /\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|ya29\.[A-Za-z0-9._-]{20,})\b/g,
    "[REDACTED]"
  );
  text = text.replace(
    /\b(password|passwd|secret|token|api[_-]?key)\b(\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi,
    "$1$2[REDACTED]"
  );
  return text;
}

async function apiJson(version, path, pageToken = null) {
  const url = new URL(apiBase + "/v" + version + path);
  if (pageToken) url.searchParams.set("page-token", pageToken);

  const response = await fetch(url, {
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error("CircleCI API v" + version + " returned HTTP " + response.status);
  }
  return response.json();
}

async function listItems(version, path, maxItems) {
  const items = [];
  let pageToken = null;

  while (items.length < maxItems) {
    const page = await apiJson(version, path, pageToken);
    items.push(...(Array.isArray(page.items) ? page.items : []));
    pageToken = page.next_page_token || null;
    if (!pageToken || !Array.isArray(page.items) || page.items.length === 0) break;
  }

  return items.slice(0, maxItems);
}

async function readOutput(outputUrl) {
  const response = await fetch(outputUrl);
  if (!response.ok) return "[Step output unavailable: HTTP " + response.status + "]";
  const raw = await response.text();

  let messages = [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      messages = parsed.map((item) => item?.message ?? item?.text ?? "");
    } else if (Array.isArray(parsed?.output)) {
      messages = parsed.output.map((item) => item?.message ?? item?.text ?? "");
    } else {
      messages = [raw];
    }
  } catch {
    messages = [raw];
  }

  const clean = redact(messages.filter(Boolean).join("\n"));
  const tail = clean.split(/\r?\n/).slice(-45).join("\n");
  return tail.length > 6000 ? tail.slice(-6000) : tail;
}

async function getFailedJobDiagnostics(job) {
  if (!job.job_number) return [];

  const detailPath = "/project/" + projectSlug + "/" + job.job_number;
  const details = await apiJson("1.1", detailPath);
  const actions = (details.steps || []).flatMap((step) =>
    (step.actions || []).map((action) => ({
      ...action,
      parent_step: step.name || null
    }))
  );

  const failedActions = actions.filter((action) => {
    const status = String(action.status || "").toLowerCase();
    const hasNonZeroExit =
      action.exit_code !== undefined &&
      action.exit_code !== null &&
      Number(action.exit_code) !== 0;
    return status === "failed" || status === "error" || hasNonZeroExit;
  });

  const candidates = (failedActions.length ? failedActions : actions.filter((a) => a.output_url).slice(-2))
    .filter((action) => action.output_url)
    .slice(0, 4);

  const diagnostics = [];
  for (const action of candidates) {
    diagnostics.push({
      step: action.parent_step || action.step || action.name || "Unnamed step",
      status: action.status || null,
      exit_code: action.exit_code ?? null,
      output_excerpt: await readOutput(action.output_url)
    });
  }
  return diagnostics;
}

const warnings = [];
const pipelines = [];
const pipelineItems = await listItems(
  "2",
  "/project/" + projectSlug + "/pipeline",
  maxPipelines
);

let failedJobsWithOutput = 0;

for (const pipeline of pipelineItems) {
  const workflowItems = await listItems(
    "2",
    "/pipeline/" + pipeline.id + "/workflow",
    maxWorkflowsPerPipeline
  );

  const workflows = [];
  for (const workflow of workflowItems) {
    const jobItems = await listItems(
      "2",
      "/workflow/" + workflow.id + "/job",
      maxJobsPerWorkflow
    );

    const jobs = [];
    for (const job of jobItems) {
      const jobRecord = {
        id: job.id,
        name: job.name,
        job_number: job.job_number ?? null,
        status: job.status ?? null,
        type: job.type ?? null,
        started_at: job.started_at ?? null,
        stopped_at: job.stopped_at ?? null,
        web_url: job.web_url ?? null
      };

      const status = String(job.status || "").toLowerCase();
      if (
        (status === "failed" || status === "unauthorized") &&
        failedJobsWithOutput < maxFailedJobsWithOutput
      ) {
        try {
          jobRecord.failure_diagnostics = await getFailedJobDiagnostics(job);
          failedJobsWithOutput += 1;
        } catch (error) {
          warnings.push(
            "Could not retrieve step output for job " +
            String(job.job_number ?? job.name) +
            ": " + redact(error.message)
          );
        }
      }
      jobs.push(jobRecord);
    }

    workflows.push({
      id: workflow.id,
      name: workflow.name,
      status: workflow.status ?? null,
      created_at: workflow.created_at ?? null,
      stopped_at: workflow.stopped_at ?? null,
      url: workflow.url ?? null,
      jobs
    });
  }

  pipelines.push({
    id: pipeline.id,
    number: pipeline.number ?? null,
    state: pipeline.state ?? null,
    created_at: pipeline.created_at ?? null,
    branch: pipeline.vcs?.branch ?? null,
    revision: pipeline.vcs?.revision ?? null,
    workflows
  });
}

const report = {
  schema_version: 1,
  generated_at: new Date().toISOString(),
  project_slug: projectSlug,
  pipeline_limit: maxPipelines,
  pipelines,
  warnings
};

await writeFile("circleci-report.json", JSON.stringify(report, null, 2) + "\n", "utf8");
console.log(
  "Generated circleci-report.json with " +
  pipelines.length +
  " recent pipelines and sanitized failure excerpts."
);
