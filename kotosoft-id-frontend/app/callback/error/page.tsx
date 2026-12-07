"use client"

import Header from "@/components/header";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import Link from "next/link";

export default function CallbackErrorPage() {
  const t = useTranslations("ErrorPages.callback");

  return (
    <>
      <Header />
      <div className="bg-background flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
        <div className="w-full max-w-sm flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-xl">{t("title")}</h1>
            <p className="text-sm text-muted-foreground">{t("description")}</p>
          </div>
          <div className="flex gap-3">
            <Link href="/api/auth/initiate">
              <Button>{t("retry")}</Button>
            </Link>
            <Link href="/">
              <Button variant="outline">{t("toHome")}</Button>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
