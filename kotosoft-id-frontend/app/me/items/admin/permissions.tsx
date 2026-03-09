"use client"

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button"
import { Card, CardFooter } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MoreHorizontalIcon } from "lucide-react"
import CreatePermissionDialog from "./dialogs/createPermissionDialog";
import { Permission } from "@/types";
import { deletePermission, listAllPermissions } from "@/actions/positions";
import { Spinner } from "@/components/ui/spinner";
import EditPermissionDialog from "./dialogs/editPermissionDialog";

export default function Permissions() {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const data = await listAllPermissions();
      setPermissions(data);
      setIsLoading(false);
    }

    load()
  }, [])

  const permissionsMemo = useMemo(() => permissions, [permissions]);

  async function handleDelete(code: string) {
    const result = await deletePermission(code)
  
    if (result.success) {
      setPermissions((prev) =>
        prev.filter((p) => p.code !== code)
      )
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg">Permissions</h2>
        <h4 className="text-sm text-muted-foreground">Here You can create permissions which later You can assign them to positions</h4>
      </div>
      <Card size="sm" className="w-full">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
          {permissionsMemo.map((permission) => (
            <TableRow key={permission.code}>
              <TableCell>{permission.code}</TableCell>
              <TableCell>{permission.description}</TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="size-8">
                      <MoreHorizontalIcon />
                      <span className="sr-only">Open menu</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <EditPermissionDialog permission={permission} />
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onClick={() => handleDelete(permission.code)}>Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
          </TableBody>
          {isLoading && <p className="mx-2 my-1 text-muted-foreground animate-pulse">Permissions are loading...</p>}
        </Table>
        <CardFooter>
          <CreatePermissionDialog />
        </CardFooter>
      </Card>
    </div>
  )
}