"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { AddressForm, type AddressValues } from "@/components/account/address-form";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { deleteAddressAction, setDefaultAddressAction } from "@/app/actions/address";

export type AddressRecord = Required<Pick<AddressValues, "id">> & AddressValues;

export function AddressList({ addresses }: { addresses: AddressRecord[] }) {
  const [editing, setEditing] = React.useState<AddressRecord | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState<AddressRecord | null>(null);
  const [pending, startTransition] = React.useTransition();
  const router = useRouter();
  const { toast } = useToast();

  const close = () => {
    setEditing(null);
    setCreating(false);
    router.refresh();
  };

  const remove = (address: AddressRecord) => {
    startTransition(async () => {
      const result = await deleteAddressAction(address.id);
      setConfirmDelete(null);
      toast({
        title: result.ok ? "Address removed." : "Could not remove that address.",
        tone: result.ok ? "success" : "error",
      });
      router.refresh();
    });
  };

  const makeDefault = (address: AddressRecord) => {
    startTransition(async () => {
      const result = await setDefaultAddressAction(address.id);
      if (result.ok) toast({ title: "Default address updated.", tone: "success" });
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[20px]">Saved addresses</h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus aria-hidden className="h-3.5 w-3.5" />
          Add address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No addresses saved"
          description="Save an address now and checkout will fill it in for you next time."
          action={<Button onClick={() => setCreating(true)}>Add your first address</Button>}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((address) => (
            <li key={address.id}>
              <Card className="h-full">
                <CardBody className="flex h-full flex-col">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-[13px] font-medium uppercase tracking-[0.1em] text-espresso">
                      {address.label}
                    </span>
                    {address.isDefault && <Badge tone="gold">Default</Badge>}
                  </div>

                  <address className="space-y-0.5 text-[13.5px] not-italic text-charcoal">
                    <p className="text-espresso">{address.fullName}</p>
                    <p>{address.line1}</p>
                    {address.line2 && <p>{address.line2}</p>}
                    <p>
                      {address.city}, {address.province}
                      {address.postalCode ? ` ${address.postalCode}` : ""}
                    </p>
                    <p className="pt-1">{address.phone}</p>
                  </address>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-taupe pt-3">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(address)}>
                      <Pencil aria-hidden className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    {!address.isDefault && (
                      <>
                        <Button size="sm" variant="ghost" disabled={pending} onClick={() => makeDefault(address)}>
                          Set default
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={pending}
                          onClick={() => setConfirmDelete(address)}
                          className="text-danger hover:bg-danger-soft"
                        >
                          <Trash2 aria-hidden className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </>
                    )}
                  </div>
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Modal open={creating} onClose={close} title="Add address" side="center" className="max-w-xl">
        <div className="p-5 sm:p-6">
          <AddressForm onSaved={close} />
        </div>
      </Modal>

      <Modal open={!!editing} onClose={close} title="Edit address" side="center" className="max-w-xl">
        <div className="p-5 sm:p-6">
          {editing && <AddressForm address={editing} onSaved={close} submitLabel="Update address" />}
        </div>
      </Modal>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete address"
        side="center"
        className="max-w-sm"
      >
        <div className="p-5">
          <p className="text-[14px] text-charcoal">
            Delete the address labelled “{confirmDelete?.label}”? This cannot be undone.
          </p>
          <div className="mt-5 flex gap-2.5">
            <Button
              variant="danger"
              loading={pending}
              onClick={() => confirmDelete && remove(confirmDelete)}
            >
              Delete
            </Button>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
