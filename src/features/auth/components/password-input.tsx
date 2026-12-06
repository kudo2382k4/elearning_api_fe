"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { IconInput } from "@/components/ui/field";

/** O mat khau co nut hien/an. */
export function PasswordInput({ invalid, ...props }: React.ComponentProps<"input"> & { invalid?: boolean }) {
  const [visible, setVisible] = React.useState(false);
  return (
    <IconInput
      {...props}
      invalid={invalid}
      type={visible ? "text" : "password"}
      autoCapitalize="none"
      spellCheck={false}
      right={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="text-foreground/70 hover:text-foreground focus-visible:ring-ring rounded-md p-2 focus-visible:ring-2 focus-visible:outline-none"
          aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          aria-pressed={visible}
        >
          {visible ? <Eye className="size-5" /> : <EyeOff className="size-5" />}
        </button>
      }
    />
  );
}
