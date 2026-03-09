"use client"

import { useState } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { createPermission, updatePermission } from "@/actions/positions";
import { Permission } from "@/types";
import { X } from "lucide-react";
import { toast } from "sonner";

interface Props {
  permission: Permission
}

interface FormData {
  code: string
  description: string
}

export default function EditPermissionDialog({ permission }: Props) {
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<FormData>()

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    const result = await updatePermission(data.code, data.description)
  
    if (!result.success) {
      toast("Failed to update permission", { icon: <X size={16} /> })
      return
    }
  
    reset()
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="w-full px-2 justify-start">Edit</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit permission</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup>
            <Field data-invalid={!!errors.code}>
              <FieldLabel htmlFor="code">Code</FieldLabel>
              <Input
                id="code"
                value={permission.code}
                disabled
              />
            </Field>
            <Field data-invalid={!!errors.description}>
              <FieldLabel htmlFor="description">
                Description
              </FieldLabel>
              <Input
                id="description"
                disabled={isSubmitting}
                aria-invalid={!!errors.description}
                {...register("description")}
                value={permission.description}
              />
            </Field>
          </FieldGroup>
          <DialogFooter className="mt-4">
            <DialogClose asChild>
              <Button variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              Update
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}