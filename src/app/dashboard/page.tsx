"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/context/SessionContext";

/** /dashboard sends the user to the home panel of their (server-verified) role. */
export default function DashboardIndex() {
  const { home } = useSession();
  const router = useRouter();
  useEffect(() => {
    router.replace(home);
  }, [home, router]);
  return null;
}
