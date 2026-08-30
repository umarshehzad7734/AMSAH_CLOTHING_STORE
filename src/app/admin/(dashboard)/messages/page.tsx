import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { listContactMessages, listSubscribers } from "@/server/admin";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { MessageList } from "@/components/admin/message-list";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  await requireAdmin();
  const [messages, subscribers] = await Promise.all([listContactMessages(), listSubscribers()]);
  const unread = messages.filter((message) => !message.isRead).length;

  return (
    <>
      <AdminPageHeader
        title="Messages"
        description={`${messages.length} enquir${messages.length === 1 ? "y" : "ies"}, ${unread} unread.`}
      />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div>
          <MessageList messages={messages} />
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Newsletter subscribers ({subscribers.length})</CardTitle>
          </CardHeader>
          <CardBody className="p-0">
            {subscribers.length === 0 ? (
              <p className="px-4 py-8 text-center text-[13px] text-charcoal">
                No subscribers yet.
              </p>
            ) : (
              <ul className="max-h-[32rem] divide-y divide-taupe overflow-y-auto">
                {subscribers.map((subscriber) => (
                  <li key={subscriber.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <a
                      href={`mailto:${subscriber.email}`}
                      className="min-w-0 truncate text-[13px] text-espresso underline-offset-2 hover:underline"
                    >
                      {subscriber.email}
                    </a>
                    <span className="shrink-0 text-[12px] text-charcoal-light">
                      {formatDate(subscriber.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
