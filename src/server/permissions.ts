import "server-only";
import { DEFAULT_MATRIX, permsFor, type AppRole, type Matrix, type ModuleKey, type PermAction } from "@/lib/security/rbac";
import { HttpError } from "./http";
import { getJSON, setJSON } from "./store";

const KEY = "rbac:matrix";

export async function getMatrix(): Promise<Matrix> {
  const saved = await getJSON<Matrix>(KEY);
  return { ...DEFAULT_MATRIX, ...(saved ?? {}) };
}

export async function saveMatrix(m: Matrix) {
  await setJSON(KEY, m);
}

/** Throws 403 unless the role holds this permission in the current matrix. */
export async function requirePerm(role: AppRole, module: ModuleKey, action: PermAction) {
  if (!permsFor(await getMatrix(), role, module).includes(action))
    throw new HttpError(403, "Your role does not have permission for this. Ask the Super Admin.");
}
