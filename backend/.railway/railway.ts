import { defineRailway, github, project, service } from "railway/iac";

export default defineRailway(() => {
  const TaskManagement = service("Task-Management", {
    source: github("muhamadidris4357-art/Task-Management", { branch: "main", commitSha: "0e9aa8533338decbc2961a9d48524e5bd9075e34", upstreamUrl: "https://github.com/muhamadidris4357-art/Task-Management" }),
    build: { buildEnvironment: "V3", builder: "RAILPACK" },
    start: "npm run migrate && node dist/index.js",
    replicas: { "asia-southeast1-eqsg3a": 1 },
    networking: { privateNetworkEndpoint: "task-management" },
  });

  return project("cooperative-possibility", {
    variables: { managed: false },
    resources: [TaskManagement],
  });
});
