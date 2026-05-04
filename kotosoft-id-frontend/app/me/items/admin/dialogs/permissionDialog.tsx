"use client"

import { useState } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { addPermission, editPermission } from "@/actions/positions";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import type { Permission } from "@/types";

interface CreateProps {
  mode: "create";
  trigger: React.ReactNode;
  onSuccess: (permission: Permission) => void;
}

interface EditProps {
  mode: "edit";
  permission: Permission;
  trigger: React.ReactNode;
  onSuccess: (permission: Permission) => void;
}

type Props = CreateProps | EditProps;

interface FormData {
  code: string;
  description: string;
}

export function PermissionDialog(props: Props) {
  const t = useTranslations("MePage.items.admin.permissions")
  const locale = useLocale()
  const isEdit = props.mode === "edit"

  const [open, setOpen] = useState(false)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    defaultValues: isEdit ? { code: props.permission.code, description: props.permission.description ?? "" } : { code: "", description: "" },
  })

  function handleOpenChange(o: boolean) {
    setOpen(o)
    if (!o) reset(isEdit ? { code: props.permission.code, description: props.permission.description ?? "" } : { code: "", description: "" })
  }

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    const result = isEdit
      ? await editPermission((props as EditProps).permission.code, data.description || undefined, locale)
      : await addPermission(data.code, data.description || undefined, locale)

    if (!result.success) {
      toast(isEdit ? t("edit.error") : t("create.error"), { icon: <X size={16} /> })
      return
    }

    const updated: Permission = isEdit
      ? { ...(props as EditProps).permission, description: data.description }
      : { id: crypto.randomUUID(), code: data.code, name: data.code, description: data.description, created_at: new Date().toISOString() }

    toast(isEdit ? t("edit.success") : t("create.success"), { icon: <Check size={16} /> })
    props.onSuccess(updated)
    reset()
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{props.trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? t("edit.title") : t("create.title")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup>
            <Field data-invalid={!!errors.code}>
              <FieldLabel htmlFor="code">{isEdit ? t("edit.code") : t("create.code")}</FieldLabel>
              <Input
                id="code"
                disabled={isEdit || isSubmitting}
                aria-invalid={!!errors.code}
                {...register("code", { validate: (v) => isEdit || v.trim().length > 0 || t("create.codeRequired") })}
              />
              {errors.code && <FieldError>{errors.code.message}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="description">{isEdit ? t("edit.description") : t("create.description")}</FieldLabel>
              <Input id="description" disabled={isSubmitting} {...register("description")} />
            </Field>
          </FieldGroup>
          <DialogFooter className="mt-4">
            <DialogClose asChild>
              <Button variant="outline" type="button">{isEdit ? t("edit.cancel") : t("create.cancel")}</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              {isEdit ? t("edit.save") : t("create.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}