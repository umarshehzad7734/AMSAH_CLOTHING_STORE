"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toggleCustomerActiveAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

export function CustomerActions({ userId, isActive }: { userId: string; isActive: boolean }) {
  const [confirming, setConfirming] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const router = useRouter();
  const { toast } = useToast();

  const toggle = () => {
    startTransition(async () => {
      const result = await toggleCustomerActiveAction(userId);
      toast({ title: result.message ?? "Updated.", tone: result.ok ? "success" : "error" });
      setConfirming(false);
      router.refresh();
    });
  };

  return (
    <>
      <Button
        variant={isActive ? "outline" : "primary"}
        size="sm"
        onClick={() => setConfirming(true)}
        className={isActive ? "text-danger" : undefined}
      >
        {isActive ? "Deactivate account" : "Reactivate account"}
      </Button>

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        title={isActive ? "Deactivate customer" : "Reactivate customer"}
        side="center"
        className="max-w-sm"
      >
        <div className="p-5">
          <p className="text-[14px] text-charcoal">
            {isActive
              ? "A deactivated customer cannot sign in. Their orders and history stay intact."
              : "This customer will be able to sign in again."}
          </p>
          <div className="mt-5 flex gap-2.5">
            <Button variant={isActive ? "danger" : "primary"} loading={pending} onClick={toggle}>
              {isActive ? "Deactivate" : "Reactivate"}
            </Button>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
