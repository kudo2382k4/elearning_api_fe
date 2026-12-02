"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, IconInput } from "@/components/ui/field";
import { isApiError, type ApiError } from "@/lib/api/types";
import { resendVerification, verifyEmail } from "../api";
import { formatMmSs, useCountdown } from "../hooks/use-countdown";
import { usePostLoginRedirect } from "../hooks/use-post-login-redirect";
import { isEmail } from "../schemas";
import { AuthErrorCode } from "../types";
import { AuthIcon } from "./auth-layouts";
import { OtpInput } from "./otp-input";

const RESEND_SECONDS = 60;

/** "hocsinh@email.com" -> "ho****@email.com" (giong backend). */
export function maskEmail(email: string) {
  const at = email.indexOf("@");
  if (at <= 0) return email;
  return `${email.slice(0, Math.min(2, at))}****${email.slice(at)}`;
}

/** So giay con phai cho lay tu thong bao 429 cua backend ("Vui lòng đợi 42 giây ..."). */
function secondsFrom(error: ApiError) {
  const m = /(\d+)\s*giây/.exec(error.message);
  return m ? Number(m[1]) : RESEND_SECONDS;
}

export function VerifyEmailForm() {
  const router = useRouter();
  const params = useSearchParams();
  const redirectAfterLogin = usePostLoginRedirect();

  const initialEmail = params.get("email") ?? "";
  const [email, setEmail] = useState(initialEmail);
  const [emailInput, setEmailInput] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const countdown = useCountdown(params.get("sent") === "1" ? RESEND_SECONDS : 0);

  const verify = useMutation({
    mutationFn: (otp: string) => verifyEmail(email, otp),
    onSuccess: (session) => {
      toast.success("Xác thực email thành công!");
      void redirectAfterLogin(session);
    },
    onError: (e) => {
      setCode("");
      if (isApiError(e) && e.code === AuthErrorCode.EMAIL_ALREADY_VERIFIED) {
        toast.info(e.message);
        router.replace(`/dang-nhap?${new URLSearchParams({ email })}`);
        return;
      }
      setError(isApiError(e) ? e.message : "Xác thực thất bại, vui lòng thử lại.");
    },
  });

  const resend = useMutation({
    mutationFn: (target: string) => resendVerification(target),
    onSuccess: (res, target) => {
      setEmail(target);
      setError(null);
      setCode("");
      countdown.start(res.retryAfterSeconds || RESEND_SECONDS);
      toast.success("Đã gửi mã xác thực mới. Vui lòng kiểm tra email.");
    },
    onError: (e, target) => {
      if (!isApiError(e)) {
        setError("Không gửi được mã, vui lòng thử lại.");
      } else if (e.code === AuthErrorCode.VERIFICATION_RESEND_TOO_SOON) {
        setEmail(target);
        countdown.start(secondsFrom(e));
      } else if (e.code === AuthErrorCode.EMAIL_ALREADY_VERIFIED) {
        toast.info(e.message);
        router.replace(`/dang-nhap?${new URLSearchParams({ email: target })}`);
      } else {
        setError(e.message);
      }
    },
  });

  // Tu dang nhap sang (tai khoan chua xac thuc): gui ma moi mot lan
  const autoResent = useRef(false);
  useEffect(() => {
    if (!autoResent.current && params.get("resend") === "1" && isEmail(initialEmail)) {
      autoResent.current = true;
      resend.mutate(initialEmail);
    }
  }, [params, initialEmail, resend]);

  // Chua biet email (vd dang nhap bang SDT): hoi email truoc
  if (!isEmail(email)) {
    return (
      <div className="text-center">
        <AuthIcon>
          <Mail />
        </AuthIcon>
        <h1 className="mt-7 text-[28px] font-semibold tracking-tight">Xác thực email</h1>
        <p className="text-foreground/75 mt-3 text-lg">
          Nhập email bạn đã dùng để đăng ký, chúng tôi sẽ gửi mã 6 số.
        </p>
        <form
          noValidate
          className="mt-8 space-y-6 text-left"
          onSubmit={(e) => {
            e.preventDefault();
            if (!isEmail(emailInput)) {
              setError("Email không hợp lệ");
              return;
            }
            resend.mutate(emailInput.trim());
          }}
        >
          <Field id="email" label="Email" error={error ?? undefined}>
            <IconInput
              id="email"
              type="email"
              autoComplete="email"
              placeholder="Nhập địa chỉ email"
              value={emailInput}
              invalid={!!error}
              onChange={(e) => {
                setEmailInput(e.target.value);
                setError(null);
              }}
            />
          </Field>
          <Button type="submit" size="lg" className="w-full" disabled={resend.isPending}>
            {resend.isPending ? "Đang gửi…" : "Gửi mã xác thực"}
          </Button>
        </form>
        <BackToLogin />
      </div>
    );
  }

  return (
    <div className="text-center">
      <AuthIcon>
        <Mail />
      </AuthIcon>
      <h1 className="mt-7 text-[28px] font-semibold tracking-tight">Xác thực email</h1>
      <p className="text-foreground/80 mt-4 text-lg leading-relaxed">
        Chúng tôi đã gửi mã 6 số đến email
        <br />
        <strong className="text-foreground font-semibold">{maskEmail(email)}</strong>.
        <br />
        Vui lòng nhập mã để tiếp tục.
      </p>

      <form
        noValidate
        className="mt-10"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length !== 6) {
            setError("Vui lòng nhập đủ 6 chữ số");
            return;
          }
          verify.mutate(code);
        }}
      >
        <OtpInput
          value={code}
          autoFocus
          invalid={!!error}
          disabled={verify.isPending}
          onChange={(v) => {
            setCode(v);
            setError(null);
          }}
          onComplete={(v) => verify.mutate(v)}
        />
        <div className="min-h-7 pt-2" aria-live="polite">
          {error && (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          )}
        </div>
        <Button type="submit" size="lg" className="mt-2 w-full" disabled={verify.isPending}>
          {verify.isPending ? "Đang xác nhận…" : "Xác nhận"}
        </Button>
      </form>

      <p className="text-foreground/80 mt-8 text-lg" aria-live="polite">
        {countdown.running ? (
          <>
            Gửi lại mã sau{" "}
            <span className="text-primary font-semibold tabular-nums">{formatMmSs(countdown.remaining)}</span>
          </>
        ) : (
          <>
            Không nhận được mã?{" "}
            <button
              type="button"
              className="text-primary font-semibold hover:underline disabled:opacity-60"
              disabled={resend.isPending}
              onClick={() => resend.mutate(email)}
            >
              {resend.isPending ? "Đang gửi…" : "Gửi lại mã"}
            </button>
          </>
        )}
      </p>
      <BackToLogin />
    </div>
  );
}

function BackToLogin() {
  return (
    <Link
      href="/dang-nhap"
      className="text-foreground/80 hover:text-foreground mt-6 inline-flex items-center gap-2 text-[15px]"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Quay lại đăng nhập
    </Link>
  );
}
