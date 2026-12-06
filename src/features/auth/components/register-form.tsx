"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, IconInput } from "@/components/ui/field";
import { isApiError } from "@/lib/api/types";
import { register as registerAccount } from "../api";
import { registerSchema, type RegisterValues } from "../schemas";
import { AuthErrorCode } from "../types";
import { PasswordInput } from "./password-input";
import { PasswordStrengthBar } from "./password-strength";
import { SocialButtons } from "./social-buttons";

export function RegisterForm() {
  const router = useRouter();
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
    defaultValues: { fullName: "", email: "", password: "", acceptTerms: false },
  });
  const { errors } = form.formState;
  const password = useWatch({ control: form.control, name: "password" });

  const mutation = useMutation({
    mutationFn: registerAccount,
    onSuccess: (_, vars) => {
      // backend da gui ma OTP; dem nguoc gui lai bat dau ngay
      router.push(`/xac-thuc-email?${new URLSearchParams({ email: vars.email.trim(), sent: "1" })}`);
    },
    onError: (error) => {
      if (isApiError(error) && error.code === AuthErrorCode.USER_EXISTED) {
        form.setError("email", { message: "Email này đã được đăng ký. Bạn có thể đăng nhập." });
        return;
      }
      form.setError("root", {
        message: isApiError(error) ? error.message : "Đăng ký thất bại, vui lòng thử lại.",
      });
    },
  });

  return (
    <div className="mx-auto w-full max-w-[560px]">
      <h1 className="text-[34px] font-bold tracking-tight">Tạo tài khoản</h1>
      <p className="text-foreground/75 mt-3 text-lg">Bắt đầu hành trình chinh phục kỳ thi của bạn.</p>

      <form
        noValidate
        onSubmit={form.handleSubmit(({ fullName, email, password }) =>
          mutation.mutate({ fullName, email, password }),
        )}
        className="mt-10 space-y-6"
      >
        <Field id="fullName" label="Họ và tên" error={errors.fullName?.message}>
          <IconInput
            id="fullName"
            autoComplete="name"
            placeholder="Nhập họ và tên của bạn"
            invalid={!!errors.fullName}
            aria-describedby={errors.fullName ? "fullName-error" : undefined}
            {...form.register("fullName")}
          />
        </Field>

        <Field id="email" label="Email" error={errors.email?.message}>
          <IconInput
            id="email"
            type="email"
            autoComplete="email"
            placeholder="Nhập địa chỉ email"
            invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            {...form.register("email")}
          />
        </Field>

        <Field id="password" label="Mật khẩu" error={errors.password?.message}>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="Tạo mật khẩu"
            invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
            {...form.register("password")}
          />
          {password && <PasswordStrengthBar password={password} showLabel={!errors.password} />}
        </Field>

        <div className="space-y-2">
          <label className="text-foreground/85 flex items-start gap-3 text-sm leading-relaxed">
            <Checkbox
              className="mt-0.5"
              {...form.register("acceptTerms")}
              aria-invalid={!!errors.acceptTerms || undefined}
            />
            <span>
              Tôi đồng ý với{" "}
              <Link href="/dieu-khoan" className="text-primary hover:underline">
                Điều khoản sử dụng
              </Link>{" "}
              và{" "}
              <Link href="/chinh-sach-bao-mat" className="text-primary hover:underline">
                Chính sách bảo mật
              </Link>
            </span>
          </label>
          {errors.acceptTerms && (
            <p role="alert" className="text-destructive text-sm">
              {errors.acceptTerms.message}
            </p>
          )}
        </div>

        {errors.root && (
          <p role="alert" className="text-destructive rounded-md bg-red-50 px-4 py-3 text-sm">
            {errors.root.message}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? "Đang tạo tài khoản…" : "Đăng ký"}
        </Button>
      </form>

      <div className="mt-10">
        <SocialButtons label="hoặc đăng ký với" />
      </div>

      <p className="text-foreground/80 mt-12 text-center text-lg">
        Đã có tài khoản?{" "}
        <Link href="/dang-nhap" className="text-primary font-semibold hover:underline">
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
