import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { registerClockRoutes } from "./clockRoutes";

export async function registerRoutes(app: Express): Promise<Server> {
  registerClockRoutes(app);

  const httpServer = createServer(app);

  return httpServer;
}
