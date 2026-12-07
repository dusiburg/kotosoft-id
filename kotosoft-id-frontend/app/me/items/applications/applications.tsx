"use client"

import { useTranslations } from "next-intl";
import type { OAuthClient } from "@/types";
import { useState } from "react";
import { DataTable } from "./table";
import { useColumns } from "./columns";
import { CreateClientDialog } from "./createClientDialog";
import { UpdateClientDialog } from "./updateClientDialog";

interface Props {
  clientsData: OAuthClient[];
}

export default function Applications({ clientsData }: Props) {
  const t = useTranslations("MePage.items.applications");
  const [editingClient, setEditingClient] = useState<OAuthClient | null>(null);
  const [clients, setClients] = useState<OAuthClient[]>(clientsData ?? []);
  const columns = useColumns({ setClients, setEditingClient });
  
  return (
    <div className="w-full lg:max-w-2xl flex flex-col gap-8">
      <div className="lg:max-w-sm space-y-2">
        <h1 className="text-xl">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <CreateClientDialog setClients={setClients} />
      <UpdateClientDialog client={editingClient} onClose={() => setEditingClient(null)} setClients={setClients} />
      <div className="space-y-4">
        {(clients?.length ?? 0) > 0 ? <DataTable columns={columns} data={clients ?? []} /> : <h2 className="text-muted-foreground text-lg">{t("noApplications")}</h2>}
      </div>
    </div>
  );
}