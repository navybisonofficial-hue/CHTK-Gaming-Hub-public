const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const workflowLogsPath = path
  .join(__dirname, ".local", "state", "workflow-logs")
  .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const existingBlockList = Array.isArray(config.resolver.blockList)
  ? config.resolver.blockList
  : [config.resolver.blockList];

// Replit rotates these temporary directories during workflow restarts.
config.resolver.blockList = [
  ...existingBlockList,
  new RegExp(`^${workflowLogsPath}(?:/.*)?$`),
];

module.exports = config;
