import { AuthForm } from "@/components/auth-form";
import { signUp } from "@/app/auth/actions";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  const requireInviteCode = Boolean(process.env.SIGNUP_INVITE_CODE?.trim());
  return (
    <AuthForm
      mode="signup"
      action={signUp}
      requireInviteCode={requireInviteCode}
    />
  );
}
