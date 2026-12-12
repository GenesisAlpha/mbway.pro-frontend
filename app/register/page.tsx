import { AuthLayout } from "@/components/auth-layout";
import RegisterForm from "./register-form";

export default function RegisterPage() {
  return (
    <AuthLayout mode="register">
      <RegisterForm />
    </AuthLayout>
  );
}
