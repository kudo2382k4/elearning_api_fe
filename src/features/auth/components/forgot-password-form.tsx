"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Lock, Mail, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, IconInput } from "@/components/ui/field";
import { isApiError } from "@/lib/api/types";
import { forgotPassword } from "../api";
import { forgotPasswordSchema, type ForgotPasswordValues } from "../schemas";
import { AuthIcon } from "./auth-layouts";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const { errors } = form.formState;

  const mutation = useMutation({
    mutationFn: (v: ForgotPasswordValues) => forgotPassword(v.email),
    onSuccess: (_, v) => setSentTo(v.email.trim()),
    onError: (e) =>
      form.setError("email", {
        message: isApiError(e) ? e.message : "Không gửi được yêu cầu, vui lòng thử lại.",
      }),
  });

  if (sentTo) {
    // Backend luon tra ve thanh cong (khong tiet lo email co ton tai) -> thong bao trung tinh
    return (
      <div className="text-center">
        <AuthIcon>
          <MailCheck />
        </AuthIcon>
        <h1 className="mt-7 text-[28px] font-bold tracking-tight">Kiểm tra email của bạn</h1>
        <p className="text-foreground/80 mt-3 text-lg leading-relaxed">
          Nếu <strong className="text-foreground">{sentTo}</strong> đã đăng ký, chúng tôi đã gửi liên kết đặt
          lại mật khẩu. Liên kết có hiệu lực trong 30 phút.
        </p>
        <p className="text-muted-foreground mt-4 text-sm">
          Không thấy email? Hãy kiểm tra thư mục Spam hoặc Quảng cáo.
        </p>
        <Button variant="outline" size="lg" className="mt-8 w-full" onClick={() => setSentTo(null)}>
          Gửi lại với email khác
        </Button>
        <BackLink />
      </div>
    );
  }

  return (
    <div className="text-center">
      <AuthIcon>
        <Lock />
      </AuthIcon>
      <h1 className="mt-7 text-[34px] font-bold tracking-tight">Quên mật khẩu?</h1>
      <p className="text-foreground/80 mt-3 text-lg leading-relaxed">
        Nhập email của bạn, chúng tôi sẽ gửi liên kết đặt lại mật khẩu.
      </p>

      <form
        noValidate
        onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
        className="mt-10 space-y-8 text-left"
      >
        <Field id="email" label="Email" error={errors.email?.message}>
          <IconInput
            id="email"
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="Nhập địa chỉ email"
            leftIcon={<Mail />}
            invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            {...form.register("email")}
          />
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? "Đang gửi…" : "Gửi liên kết đặt lại"}
        </Button>
      </form>
      <BackLink />
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/dang-nhap"
      className="text-primary mt-6 inline-flex items-center gap-2 text-base font-semibold hover:underline"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Quay lại đăng nhập
    </Link>
  );
}
