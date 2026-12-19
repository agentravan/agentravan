"use client";

import * as React from "react";
import { useSession } from "@/context/SessionContext";
import { api } from "@/lib/api";
import { DEFAULT_MATRIX, permsFor, type Matrix, type ModuleKey, type PermAction } from "@/lib/security/rbac";

let cache: { key: string; matrix: Matrix } | null = null;
const listeners = new Set<() => void>();

/** Asks the server again (after the Super Admin saves the matrix). */
export function refreshPerms() {
  cache = null;
  listeners.forEach((l) => l());
}

/**
 * The signed-in role's permissions from the server. This only shapes the UI;
 * every API that changes real data checks the same matrix on the server.
 */
export function usePerms() {
  const { user } = useSession();
  const key = `${user.id}:${user.role}`;
  const [matrix, setMatrix] = React.useState<Matrix>(cache?.key === key ? cache.matrix : DEFAULT_MATRIX);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    const l = () => setTick((t) => t + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  React.useEffect(() => {
    if (cache?.key === key) return setMatrix(cache.matrix);
    let alive = true;
    api<{ matrix: Matrix }>("/api/permissions").then((r) => {
      if (!alive || !r.ok) return;
      cache = { key, matrix: r.data.matrix };
      setMatrix(r.data.matrix);
    });
    return () => {
      alive = false;
    };
  }, [key, tick]);

  const can = React.useCallback(
    (module: ModuleKey, action: PermAction = "view") => permsFor(matrix, user.role, module).includes(action),
    [matrix, user.role],
  );
  return { can, matrix };
}
