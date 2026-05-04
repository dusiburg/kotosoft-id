import { fetchUser } from "@/actions/auth";
import { redirect } from "next/navigation";
import MeComponent from "./component";
import { fetchConsents } from "@/actions/consents";
import { fetchAllPositions, fetchAllPermissions, fetchAdminUsers, fetchMyPositions } from "@/actions/positions";
import { getLocale } from "next-intl/server";
import { Document } from "@/types";

export default async function Me() {
  const locale = await getLocale();
  const user = await fetchUser();

  if (!user) {
    redirect("/api/auth/initiate");
  }

  const documents: Document[] = [];

  const [consents, myPositions] = await Promise.all([
    fetchConsents(),
    fetchMyPositions(locale),
  ]);
  const granted = new Set(myPositions.flatMap((position) => position.permissions.map((p) => p.code)));
  const canManage = granted.has("positions.manage");
  const canAssign = granted.has("positions.assign");
  const canRevoke = granted.has("positions.revoke");
  const canAccessAdmin = canManage || canAssign || canRevoke;

  const [permissions, positions, adminUsers] = await Promise.all([
    canAccessAdmin && canManage ? fetchAllPermissions(locale) : Promise.resolve<null>(null),
    canAccessAdmin && (canManage || canAssign || canRevoke) ? fetchAllPositions(locale) : Promise.resolve<null>(null),
    canAccessAdmin && (canAssign || canRevoke) ? fetchAdminUsers(locale).then((data) => data ?? []) : Promise.resolve<null>(null),
  ]);

  return (
    <MeComponent
      userData={user}
      documentsData={documents}
      consentsData={consents}
      permissionsData={permissions}
      positionsData={positions}
      adminUsersData={adminUsers}
      canManagePositions={canManage}
      canAssignPositions={canAssign}
      canRevokePositions={canRevoke}
      canAccessAdmin={canAccessAdmin}
    />
  );
}
