"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { XCircle } from "lucide-react";
import { cancelOrderAction } from "@/app/actions/order";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { useToast } from "@/components/ui/toast";

/**
 * Cancel button, shown only while an order is still early enough to cancel.
 * The server re-checks that, so this is convenience rather than the guard.
 */
export function CancelOrder({ orderNumber }: { orderNumber: string }) {
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const router = useRouter();
  const { toast } = useToast();

  const cancel = () => {
    setError(null);
    startTransition(async () => {
      const result = await cancelOrderAction(orderNumber, reason);
      if (result.ok) {
        setOpen(false);
        toast({ title: result.message, tone: "success" });
        router.refresh();
      } else {
        setError(result.message);
      }
    });
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="text-danger hover:border-danger"
      >
        <XCircle aria-hidden className="h-3.5 w-3.5" />
        Cancel order
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Cancel order"
        side="center"
        className="max-w-md"
      >
        <div className="p-5">
          <p className="text-[14px] text-charcoal">
            Cancel order <strong className="text-espresso">{orderNumber}</strong>? The items go back
            into stock and we will not dispatch anything.
          </p>

          {error && (
            <Alert tone="danger" className="mt-4">
              {error}
            </Alert>
          )}

          <Field
            id="cancel-reason"
            label="Reason (optional)"
            hint="It helps us improve — but you do not have to give one."
            className="mt-4"
          >
            <Textarea
              id="cancel-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={400}
              className="min-h-20"
              placeholder="Ordered the wrong size, changed my mind…"
            />
          </Field>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <Button variant="danger" loading={pending} onClick={cancel}>
              Cancel this order
            </Button>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Keep my order
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
