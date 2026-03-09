"use client"

import { useEffect, useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import type { Position } from "@/types"
import { Spinner } from "@/components/ui/spinner"
import { getMyPositions } from "@/actions/positions"
import Permissions from "./admin/permissions"
// import Positions from "./admin/positions"

export default function Admin() {
  const t = useTranslations("MePage.items.admin")
  const locale = useLocale()

  const [positions, setPositions] = useState<Position[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMyPositions(locale)
      .then(setPositions)
      .finally(() => setLoading(false))
  }, [locale])

  return (
    <div className="w-full lg:max-w-xl flex flex-col gap-6">
      <h1 className="text-xl">{t("title")}</h1>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner />
          <span>{t("loading")}</span>
        </div>
      )}

      {!loading && (
        <div className="space-y-8">
          <Permissions />
          {/* <Positions /> */}
        </div>
      )}
    </div>
  )
}