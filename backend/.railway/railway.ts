import { defineRailway, github, project, service } from "railway/iac";

export default defineRailway(() => {
  const TaskManagement = service("Task-Management", {
    source: github("muhamadidris4357-art/Task-Management", { branch: "main", commitSha: "11d00b3e832b8e09c1f96006a01655a250d13313", upstreamUrl: "https://github.com/muhamadidris4357-art/Task-Management" }),
    build: { buildEnvironment: "V3", builder: "RAILPACK" },
    start: "npm run dev",
    replicas: { "asia-southeast1-eqsg3a": 1 },
    networking: { privateNetworkEndpoint: "task-management" },
  });

  return project("cooperative-possibility", {
    variables: { managed: false },
    resources: [TaskManagement],
  });
});
