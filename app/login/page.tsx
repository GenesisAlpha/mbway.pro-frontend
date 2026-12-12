import { AuthLayout } from "@/components/auth-layout";
import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <AuthLayout mode="login">
      <LoginForm />
    </AuthLayout>
  );
}
