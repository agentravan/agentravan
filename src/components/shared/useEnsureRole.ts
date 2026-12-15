"use client";

import { useEffect } from "react";
import { useSchool } from "@/context/SchoolContext";
import type { Role } from "@/data/types";

/** Keeps the stored role in step with the panel the user opened by URL. */
export function useEnsureRole(role: Role) {
  const { state, setRole, hydrated } = useSchool();
  useEffect(() => {
    if (hydrated && state.role !== role) setRole(role);
  }, [hydrated, state.role, role, setRole]);
}
