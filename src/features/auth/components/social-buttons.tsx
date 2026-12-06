"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/**
 * Dang nhap bang Google / Facebook: chua bat (can OAuth client id). Nut van hien de giu bo cuc,
 * bam se bao "sap ra mat". Khi lam that, them logo chinh thuc theo huong dan thuong hieu cua tung ben.
 */
export function SocialButtons({ label = "hoặc tiếp tục với" }: { label?: string }) {
  const soon = (provider: string) => toast.info(`Đăng nhập bằng ${provider} sẽ sớm ra mắt.`);
  return (
    <div className="space-y-5">
      <div className="text-muted-foreground flex items-center gap-4 text-sm">
        <span className="bg-border h-px flex-1" />
        {label}
        <span className="bg-border h-px flex-1" />
      </div>
      <div className="space-y-3">
        <Button type="button" variant="secondary" size="lg" className="w-full" onClick={() => soon("Google")}>
          Tiếp tục với Google
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="w-full"
          onClick={() => soon("Facebook")}
        >
          Tiếp tục với Facebook
        </Button>
      </div>
    </div>
  );
}
