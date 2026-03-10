import { fetchUser } from "@/actions/auth";
import { redirect } from "next/navigation";
import MeComponent from "./component";
import { fetchConsents } from "@/actions/consents";
import { fetchAllPositions, fetchAllPermissions } from "@/actions/positions";

export default async function Me() {
  const user = await fetchUser();

  if (!user) {
    redirect("/api/auth/initiate");
  }

  const consents = await fetchConsents();
  const permissions = user.is_admin ? await fetchAllPermissions() : null;
  const positions = user.is_admin ? await fetchAllPositions() : null;

  return <MeComponent userData={user} consentsData={consents} permissionsData={permissions} positionsData={positions} />;
}