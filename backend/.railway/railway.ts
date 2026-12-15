import { defineRailway, github, project, service } from "railway/iac";

export default defineRailway(() => {
  const TaskManagement = service("Task-Management", {
    source: github("muhamadidris4357-art/Task-Management", { branch: "main", commitSha: "971df6e03b0f9973d331981a5f19e63b38e19253", upstreamUrl: "https://github.com/muhamadidris4357-art/Task-Management" }),
    build: { buildEnvironment: "V3", builder: "RAILPACK" },
    start: "cd backend && npm ci && npm run build && node dist/index.js",
    replicas: { "asia-southeast1-eqsg3a": 1 },
    networking: { privateNetworkEndpoint: "task-management" },
  });

  return project("cooperative-possibility", {
    variables: { managed: false },
    resources: [TaskManagement],
  });
});
