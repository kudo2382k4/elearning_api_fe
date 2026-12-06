"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, CircleCheck, LockKeyholeOpen, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/types";
import { checkResetToken, resetPassword } from "../api";
import { resetPasswordSchema, type ResetPasswordValues } from "../schemas";
import { AuthErrorCode } from "../types";
import { AuthIcon } from "./auth-layouts";
import { PasswordInput } from "./password-input";
import { PasswordRuleList, PasswordStrengthBar } from "./password-strength";

export function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";

  // Kiem tra lien ket truoc khi cho nhap mat khau
  const check = useQuery({
    queryKey: ["auth", "reset-token", token],
    queryFn: () => checkResetToken(token),
    enabled: token.length > 0,
    retry: false,
    staleTime: Infinity,
  });

  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onTouched",
    defaultValues: { newPassword: "", confirmPassword: "" },
  });
  const { errors } = form.formState;
  const password = useWatch({ control: form.control, name: "newPassword" });

  const mutation = useMutation({
    mutationFn: (v: ResetPasswordValues) => resetPassword(token, v.newPassword),
    onError: (e) =>
      form.setError("root", {
        message: isApiError(e) ? e.message : "Đặt lại mật khẩu thất bại, vui lòng thử lại.",
      }),
  });

  const linkInvalid =
    !token ||
    (check.isError && isApiError(check.error) && check.error.code === AuthErrorCode.RESET_TOKEN_INVALID) ||
    (isApiError(mutation.error) && mutation.error.code === AuthErrorCode.RESET_TOKEN_INVALID);

  if (linkInvalid) {
    return (
      <div className="text-center">
        <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-amber-50 text-amber-600 [&_svg]:size-9">
          <TriangleAlert />
        </div>
        <h1 className="mt-7 text-[28px] font-bold tracking-tight">Liên kết không còn hiệu lực</h1>
        <p className="text-foreground/80 mt-3 text-lg leading-relaxed">
          Liên kết đặt lại mật khẩu đã hết hạn hoặc đã được dùng. Vui lòng yêu cầu liên kết mới.
        </p>
        <Button asChild size="lg" className="mt-8 w-full">
          <Link href="/quen-mat-khau">Gửi lại liên kết</Link>
        </Button>
        <BackLink />
      </div>
    );
  }

  if (mutation.isSuccess) {
    return (
      <div className="text-center">
        <div className="text-success mx-auto flex size-20 items-center justify-center rounded-full bg-emerald-50 [&_svg]:size-9">
          <CircleCheck />
        </div>
        <h1 className="mt-7 text-[28px] font-bold tracking-tight">Đặt lại mật khẩu thành công</h1>
        <p className="text-foreground/80 mt-3 text-lg">Hãy đăng nhập bằng mật khẩu mới của bạn.</p>
        <Button asChild size="lg" className="mt-8 w-full">
          <Link href="/dang-nhap">Đăng nhập</Link>
        </Button>
      </div>
    );
  }

  if (check.isPending) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Đang kiểm tra liên kết">
        <Skeleton className="mx-auto size-20 rounded-full" />
        <Skeleton className="mx-auto h-8 w-56" />
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
    );
  }

  return (
    <div>
      <div className="text-center">
        <AuthIcon>
          <LockKeyholeOpen />
        </AuthIcon>
        <h1 className="mt-7 text-[28px] font-semibold tracking-tight">Đặt lại mật khẩu</h1>
      </div>

      {check.isError && !linkInvalid && (
        <p role="alert" className="text-destructive mt-6 rounded-md bg-red-50 px-4 py-3 text-sm">
          {isApiError(check.error) ? check.error.message : "Không kiểm tra được liên kết, vui lòng thử lại."}
        </p>
      )}

      <form noValidate onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="mt-10 space-y-8">
        <Field id="newPassword" label="Mật khẩu mới" error={errors.newPassword?.message}>
          <PasswordInput
            id="newPassword"
            autoComplete="new-password"
            placeholder="Nhập mật khẩu mới"
            invalid={!!errors.newPassword}
            aria-describedby="newPassword-rules"
            {...form.register("newPassword")}
          />
          <PasswordStrengthBar password={password} />
          <div id="newPassword-rules">
            <PasswordRuleList password={password} />
          </div>
        </Field>

        <Field id="confirmPassword" label="Nhập lại mật khẩu mới" error={errors.confirmPassword?.message}>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu mới"
            invalid={!!errors.confirmPassword}
            aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined}
            {...form.register("confirmPassword")}
          />
        </Field>

        {errors.root && (
          <p role="alert" className="text-destructive rounded-md bg-red-50 px-4 py-3 text-sm">
            {errors.root.message}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? "Đang lưu…" : "Đặt lại mật khẩu"}
        </Button>
      </form>
      <div className="text-center">
        <BackLink />
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/dang-nhap"
      className="text-primary mt-8 inline-flex items-center gap-2 text-base font-semibold hover:underline"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Quay lại đăng nhập
    </Link>
  );
}
