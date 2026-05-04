"use client"

import { useTranslations } from "next-intl"
import type { AdminUser, Permission, Position } from "@/types"
import Permissions from "./admin/permissions"
import Positions from "./admin/positions";
import UserPositions from "./admin/userPositions";

interface Props {
  permissions: Permission[] | null;
  setPermissions: React.Dispatch<React.SetStateAction<Permission[] | null>>;

  positions: Position[] | null;
  setPositions: React.Dispatch<React.SetStateAction<Position[] | null>>;
  users: AdminUser[] | null;
  setUsers: React.Dispatch<React.SetStateAction<AdminUser[] | null>>;
  canManagePositions: boolean;
  canAssignPositions: boolean;
  canRevokePositions: boolean;
}

export default function Admin({
  permissions,
  setPermissions,
  positions,
  setPositions,
  users,
  setUsers,
  canManagePositions,
  canAssignPositions,
  canRevokePositions,
}: Props) {
  const t = useTranslations("MePage.items.admin")

  return (
    <div className="w-full lg:max-w-xl flex flex-col gap-6">
      <h1 className="text-xl">{t("title")}</h1>
      <div className="space-y-8">
        {canManagePositions && (
          <>
            <Permissions permissions={permissions} setPermissions={setPermissions} />
            <Positions positions={positions} setPositions={setPositions} permissions={permissions} />
          </>
        )}
        {(canAssignPositions || canRevokePositions) && (
          <UserPositions
            users={users}
            setUsers={setUsers}
            positions={positions}
            canAssignPositions={canAssignPositions}
            canRevokePositions={canRevokePositions}
          />
        )}
      </div>
    </div>
  )
}