import { AuthForm } from "@/components/auth-form";
import { signIn } from "@/app/auth/actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const initialError =
    error === "confirmation"
      ? "El enlace de confirmación expiró o no es válido. Intenta iniciar sesión o solicita uno nuevo."
      : undefined;

  return <AuthForm mode="login" action={signIn} initialError={initialError} />;
}
