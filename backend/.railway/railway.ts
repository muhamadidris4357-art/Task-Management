import { defineRailway, github, project, service } from "railway/iac";

export default defineRailway(() => {
  const TaskManagement = service("Task-Management", {
    source: github("muhamadidris4357-art/Task-Management", { branch: "main", commitSha: "c6df7b05122d98a1769e0b9cc81aaa21dee8f6dc", upstreamUrl: "https://github.com/muhamadidris4357-art/Task-Management" }),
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
