import { redirect } from "next/navigation";

/** The campus gate at "/" is the sign-in screen. */
export default function LoginRedirect() {
  redirect("/");
}
