import { AuthForm } from "@/components/auth-form";
import { signIn } from "@/app/auth/actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; reset?: string }>;
}) {
  const { error, reset } = await searchParams;
  const initialError =
    error === "confirmation"
      ? "El enlace de confirmación expiró o no es válido. Intenta iniciar sesión o solicita uno nuevo."
      : error === "recovery"
        ? "El enlace de recuperación expiró o no es válido. Solicita uno nuevo."
        : undefined;
  const initialMessage =
    reset === "success"
      ? "Tu contraseña se actualizó. Ya puedes iniciar sesión."
      : undefined;

  return (
    <AuthForm
      mode="login"
      action={signIn}
      initialError={initialError}
      initialMessage={initialMessage}
    />
  );
}
