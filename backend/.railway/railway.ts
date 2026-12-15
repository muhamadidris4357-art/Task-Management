import { defineRailway, github, postgres, project, service, volume } from "railway/iac";

export default defineRailway(() => {
  const Postgres = postgres("Postgres", { region: "asia-southeast1-eqsg3a" });
  Postgres.networking = { privateNetworkEndpoint: "postgres" };
  const postgresVolume = volume("postgres-volume", { alerts: { usage: { "100": {}, "80": {}, "95": {} } }, allowOnlineResize: true, region: "asia-southeast1-eqsg3a", sizeMB: 500 });
  const TaskManagement = service("Task-Management", {
    source: github("muhamadidris4357-art/Task-Management", { branch: "main", commitSha: "a2e8115431c0dbdc45e28ceff895c681e0551deb", upstreamUrl: "https://github.com/muhamadidris4357-art/Task-Management" }),
    build: { buildEnvironment: "V3", builder: "RAILPACK" },
    start: "npm run migrate && node dist/index.js",
    replicas: { "asia-southeast1-eqsg3a": 1 },
    networking: { privateNetworkEndpoint: "task-management" },
  });

  return project("cooperative-possibility", {
    variables: { managed: false },
    resources: [Postgres, TaskManagement, postgresVolume],
  });
});
