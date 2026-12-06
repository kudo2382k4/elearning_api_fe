"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Field, IconInput } from "@/components/ui/field";
import { isApiError } from "@/lib/api/types";
import { login } from "../api";
import { usePostLoginRedirect } from "../hooks/use-post-login-redirect";
import { isEmail, loginSchema, type LoginValues } from "../schemas";
import { AuthErrorCode } from "../types";
import { Brand } from "./brand";
import { PasswordInput } from "./password-input";
import { SocialButtons } from "./social-buttons";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const redirectAfterLogin = usePostLoginRedirect();

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: params.get("email") ?? "", password: "" },
  });
  const { errors } = form.formState;

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: (session) => redirectAfterLogin(session, next),
    onError: (error, vars) => {
      if (isApiError(error) && error.code === AuthErrorCode.EMAIL_NOT_VERIFIED) {
        // dung mat khau nhung chua xac thuc: sang man nhap ma, tu gui lai ma moi
        const q = new URLSearchParams({ resend: "1" });
        if (isEmail(vars.identifier)) q.set("email", vars.identifier.trim());
        router.push(`/xac-thuc-email?${q}`);
        return;
      }
      // sai thong tin: bao duoi o mat khau nhu thiet ke
      form.setError("password", {
        message: isApiError(error) ? error.message : "Đã có lỗi xảy ra. Vui lòng thử lại.",
      });
    },
  });

  return (
    <div className="mx-auto w-full max-w-[500px]">
      <div className="mb-14 flex justify-center">
        <Brand />
      </div>
      <h1 className="mb-8 text-[34px] font-bold tracking-tight">Đăng nhập</h1>

      <form noValidate onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="space-y-6">
        <Field id="identifier" label="Email hoặc số điện thoại" error={errors.identifier?.message}>
          <IconInput
            id="identifier"
            autoComplete="username"
            inputMode="email"
            placeholder="Nhập email hoặc số điện thoại"
            invalid={!!errors.identifier}
            aria-describedby={errors.identifier ? "identifier-error" : undefined}
            {...form.register("identifier")}
          />
        </Field>

        <div className="space-y-4">
          <Field id="password" label="Mật khẩu" error={errors.password?.message}>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
              {...form.register("password")}
            />
          </Field>
          <div className="flex justify-end">
            <Link href="/quen-mat-khau" className="text-primary text-[15px] font-semibold hover:underline">
              Quên mật khẩu?
            </Link>
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? "Đang đăng nhập…" : "Đăng nhập"}
        </Button>
      </form>

      <div className="mt-8">
        <SocialButtons />
      </div>

      <p className="text-foreground/80 mt-12 text-center text-base">
        Chưa có tài khoản?{" "}
        <Link href="/dang-ky" className="text-primary font-medium hover:underline">
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
}
