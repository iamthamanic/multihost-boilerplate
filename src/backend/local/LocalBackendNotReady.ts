/**
 * Placeholder backend when desktop local profile has no open project.
 * Location: src/backend/local/LocalBackendNotReady.ts
 */

import type { AppBackend, ItemRepository, ProjectRepository } from "@/backend/AppBackend";
import type { AuthProvider } from "@/lib/auth/AuthProvider";

const NOT_READY = "Open a local project first.";

class NotReadyProjectRepository implements ProjectRepository {
  async getCurrent() {
    return null;
  }
}

class NotReadyItemRepository implements ItemRepository {
  async list() {
    return [];
  }
  async getById() {
    return null;
  }
  async create(): Promise<never> {
    throw new Error(NOT_READY);
  }
  async update(): Promise<never> {
    throw new Error(NOT_READY);
  }
  async delete(): Promise<void> {
    throw new Error(NOT_READY);
  }
}

export class LocalBackendNotReady implements AppBackend {
  readonly auth: AuthProvider;
  readonly projects = new NotReadyProjectRepository();
  readonly items = new NotReadyItemRepository();

  constructor(auth: AuthProvider) {
    this.auth = auth;
  }
}
