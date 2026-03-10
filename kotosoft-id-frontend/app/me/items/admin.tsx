"use client"

import { useTranslations } from "next-intl"
import type { Permission, Position } from "@/types"
import Permissions from "./admin/permissions"
import Positions from "./admin/positions";

interface Props {
  permissions: Permission[] | null;
  setPermissions: React.Dispatch<React.SetStateAction<Permission[] | null>>;

  positions: Position[] | null;
  setPositions: React.Dispatch<React.SetStateAction<Position[] | null>>;
}

export default function Admin({ permissions, setPermissions, positions, setPositions }: Props) {
  const t = useTranslations("MePage.items.admin")

  return (
    <div className="w-full lg:max-w-xl flex flex-col gap-6">
      <h1 className="text-xl">{t("title")}</h1>
      <div className="space-y-8">
        <Permissions permissions={permissions} setPermissions={setPermissions} />
        <Positions positions={positions} setPositions={setPositions} />
      </div>
    </div>
  )
}