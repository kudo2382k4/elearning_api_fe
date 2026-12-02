"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RotateCcwKey } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { isApiError } from "@/lib/api/types";
import { logout } from "@/lib/auth/session";
import { changePassword } from "../api";
import { changePasswordSchema, type ChangePasswordValues } from "../schemas";
import { AuthErrorCode } from "../types";
import { PasswordInput } from "./password-input";
import { PasswordRuleList, PasswordStrengthBar } from "./password-strength";

/**
 * Doi mat khau. Backend thu hoi moi phien sau khi doi -> dang xuat va dua ve trang dang nhap.
 */
export function ChangePasswordDialog({ trigger }: { trigger: React.ReactElement }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const qc = useQueryClient();
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: "onTouched",
    defaultValues: { oldPassword: "", newPassword: "", confirmPassword: "" },
  });
  const { errors } = form.formState;
  const password = useWatch({ control: form.control, name: "newPassword" });

  const mutation = useMutation({
    mutationFn: (v: ChangePasswordValues) => changePassword(v.oldPassword, v.newPassword),
    onSuccess: async () => {
      toast.success("Đổi mật khẩu thành công. Vui lòng đăng nhập lại.");
      setOpen(false);
      await logout();
      qc.clear();
      router.replace("/dang-nhap");
    },
    onError: (e) => {
      if (isApiError(e) && e.code === AuthErrorCode.PASSWORD_NOT_MATCH) {
        form.setError("oldPassword", { message: e.message });
      } else if (isApiError(e) && e.code === AuthErrorCode.SAME_OLD_PASSWORD) {
        form.setError("newPassword", { message: e.message });
      } else {
        form.setError("root", {
          message: isApiError(e) ? e.message : "Đổi mật khẩu thất bại, vui lòng thử lại.",
        });
      }
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) form.reset();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form noValidate onSubmit={form.handleSubmit((v) => mutation.mutate(v))}>
          <div className="border-b px-6 pt-8 pb-6 sm:px-8">
            <div className="bg-primary-soft text-primary flex size-14 items-center justify-center rounded-full">
              <RotateCcwKey className="size-7" aria-hidden />
            </div>
            <DialogTitle className="mt-5">Đổi mật khẩu</DialogTitle>
            <DialogDescription className="mt-2">
              Đảm bảo tài khoản của bạn được bảo mật bằng một mật khẩu mạnh.
            </DialogDescription>
          </div>

          <div className="space-y-6 px-6 py-7 sm:px-8">
            <Field id="oldPassword" label="Mật khẩu hiện tại" error={errors.oldPassword?.message}>
              <PasswordInput
                id="oldPassword"
                autoComplete="current-password"
                placeholder="Nhập mật khẩu hiện tại"
                invalid={!!errors.oldPassword}
                {...form.register("oldPassword")}
              />
            </Field>
            <Field id="newPassword" label="Mật khẩu mới" error={errors.newPassword?.message}>
              <PasswordInput
                id="newPassword"
                autoComplete="new-password"
                placeholder="Nhập mật khẩu mới"
                invalid={!!errors.newPassword}
                aria-describedby="cp-rules"
                {...form.register("newPassword")}
              />
              <PasswordStrengthBar password={password} />
            </Field>
            <Field id="confirmPassword" label="Nhập lại mật khẩu mới" error={errors.confirmPassword?.message}>
              <PasswordInput
                id="confirmPassword"
                autoComplete="new-password"
                placeholder="Xác nhận mật khẩu mới"
                invalid={!!errors.confirmPassword}
                {...form.register("confirmPassword")}
              />
            </Field>
            <div id="cp-rules" className="bg-primary-soft/60 rounded-xl px-5 py-4">
              <p className="mb-2 text-[15px] font-semibold">Yêu cầu mật khẩu:</p>
              <PasswordRuleList password={password} />
            </div>
            {errors.root && (
              <p role="alert" className="text-destructive rounded-md bg-red-50 px-4 py-3 text-sm">
                {errors.root.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-4 border-t px-6 py-6 sm:px-8">
            <DialogClose asChild>
              <Button type="button" variant="outline" size="lg" className="min-w-24">
                Hủy
              </Button>
            </DialogClose>
            <Button type="submit" size="lg" className="min-w-32" disabled={mutation.isPending}>
              {mutation.isPending ? "Đang cập nhật…" : "Cập nhật"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
