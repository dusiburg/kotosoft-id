"use client"

import { useState } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { createPermission } from "@/actions/positions";
import { toast } from "sonner";
import { X } from "lucide-react";

interface FormData {
  code: string
  description: string
}

export default function CreatePermissionDialog() {
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<FormData>()

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    const result = await createPermission(data.code, data.description)
  
    if (!result.success) {
      toast("Failed to create permission", { icon: <X size={16} /> })
      return
    }
  
    reset()
    window.location.reload()
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="w-full">
          Add permission
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create permission</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup>
            <Field data-invalid={!!errors.code}>
              <FieldLabel htmlFor="code">Code</FieldLabel>
              <Input
                id="code"
                disabled={isSubmitting}
                aria-invalid={!!errors.code}
                {...register("code", {
                  required: "Code is required"
                })}
              />
              {errors.code && (
                <FieldError>{errors.code.message}</FieldError>
              )}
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
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}