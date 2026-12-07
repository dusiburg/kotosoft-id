import { fetchSession } from "@/actions/oauth";
import { isValidSlugToken } from "@/lib/server-api";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function OAuthPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  try {
    const session = (await searchParams).session as string | undefined;
    if (!session || !isValidSlugToken(session)) redirect("/oauth/error");

    const data = await fetchSession(session);
    if (!data) redirect("/oauth/error");

    const store = await cookies();
    const accessToken = store.get("access_token")?.value;

    if (accessToken) {
      redirect(`/consent?session=${encodeURIComponent(session)}`);
    }

    redirect(`/login?session=${encodeURIComponent(session)}`);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    console.error("OAuth page error:", error);
    redirect("/oauth/error");
  }
}
