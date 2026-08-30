"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Mail, MailOpen } from "lucide-react";
import { markMessageReadAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDateTime } from "@/lib/client-utils";
import { cn } from "@/lib/utils";

export type MessageRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
};

export function MessageList({ messages }: { messages: MessageRow[] }) {
  const [pending, startTransition] = React.useTransition();
  const router = useRouter();

  const toggleRead = (message: MessageRow) => {
    startTransition(async () => {
      await markMessageReadAction(message.id, !message.isRead);
      router.refresh();
    });
  };

  if (messages.length === 0) {
    return (
      <EmptyState
        icon={Mail}
        title="No messages yet"
        description="Enquiries sent through the contact form appear here."
      />
    );
  }

  return (
    <ul className="space-y-3">
      {messages.map((message) => (
        <li
          key={message.id}
          className={cn(
            "border bg-white p-4",
            message.isRead ? "border-taupe" : "border-espresso",
          )}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[15px] font-medium text-espresso">{message.subject}</h2>
                {!message.isRead && <Badge tone="warning">New</Badge>}
              </div>
              <p className="mt-1 text-[13px] text-charcoal">
                {message.name} ·{" "}
                <a href={`mailto:${message.email}`} className="underline underline-offset-2">
                  {message.email}
                </a>
                {message.phone && (
                  <>
                    {" · "}
                    <a href={`tel:${message.phone}`} className="underline underline-offset-2">
                      {message.phone}
                    </a>
                  </>
                )}
              </p>
              <p className="mt-0.5 text-[12px] text-charcoal-light">
                {formatDateTime(message.createdAt)}
              </p>
            </div>

            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => toggleRead(message)}
            >
              {message.isRead ? (
                <>
                  <Mail aria-hidden className="h-3.5 w-3.5" />
                  Mark unread
                </>
              ) : (
                <>
                  <MailOpen aria-hidden className="h-3.5 w-3.5" />
                  Mark read
                </>
              )}
            </Button>
          </div>

          <p className="mt-3 whitespace-pre-line border-t border-taupe pt-3 text-[13.5px] leading-relaxed text-charcoal">
            {message.message}
          </p>
        </li>
      ))}
    </ul>
  );
}
