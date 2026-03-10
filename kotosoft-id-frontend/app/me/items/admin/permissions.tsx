"use client"

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MoreHorizontalIcon } from "lucide-react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { PermissionDialog } from "./dialogs/permissionDialog";
import { removePermission } from "@/actions/positions";
import type { Permission } from "@/types";

interface Props {
  permissions: Permission[] | null;
  setPermissions: React.Dispatch<React.SetStateAction<Permission[] | null>>;
}

export default function Permissions({ permissions, setPermissions }: Props) {
  const t = useTranslations("MePage.items.admin.permissions")
  const pt = useTranslations("permissions")

  function handleCreated(permission: Permission) {
    setPermissions((prev) => [...(prev || []), permission])
  }

  function handleUpdated(code: string, permission: Permission) {
    setPermissions((prev) => (prev || []).map((p) => (p.code === code ? permission : p)))
  }

  async function handleDelete(code: string) {
    const result = await removePermission(code)
    if (result.success) {
      setPermissions((prev) => (prev || []).filter((p) => p.code !== code))
      toast(t("delete.success"), { icon: <Check size={16} /> })
    } else {
      toast(t("delete.error"), { icon: <X size={16} /> })
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <Table>
        <TableHeader className="rounded-lg">
          <TableRow>
            <TableHead>{t("columns.code")}</TableHead>
            <TableHead>{t("columns.description")}</TableHead>
            <TableHead className="text-right">{t("columns.actions")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {permissions?.length === 0 && (
            <TableRow>
              <TableCell colSpan={3} className="text-center text-sm text-muted-foreground py-6">{t("empty")}</TableCell>
            </TableRow>
          )}
          {permissions?.map((permission) => (
            <TableRow key={permission.code}>
              <TableCell className="font-mono">{permission.code}</TableCell>
              <TableCell className="text-muted-foreground">{pt(`${permission.code}`)}</TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="size-8">
                      <MoreHorizontalIcon />
                      <span className="sr-only">{t("columns.actions")}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <PermissionDialog
                      mode="edit"
                      permission={permission}
                      onSuccess={(updated) => handleUpdated(permission.code, updated)}
                      trigger={<Button variant="ghost" size="sm" className="w-full px-2 justify-start">{t("actions.edit")}</Button>}
                    />
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onClick={() => handleDelete(permission.code)}>{t("actions.delete")}</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <PermissionDialog
        mode="create"
        onSuccess={handleCreated}
        trigger={<Button variant="outline" size="sm" className="w-full">{t("actions.create")}</Button>}
      />
    </div>
  )
}