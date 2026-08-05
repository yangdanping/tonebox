import * as React from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { ApiError } from "@/api/http"
import { Button } from "@/components/ui/button"
import type { Pedal } from "@/features/pedals/pedals.types"
import { useI18n } from "@/i18n/useI18n"

import { createOrder } from "./api"
import {
  calculateOrderPreview,
  getBusinessDate,
  validateRentalRequest,
} from "./order-preview"
import { orderKeys } from "./queries"
import type { CreateOrderInput } from "./orders.types"

const fieldClassName =
  "min-h-11 border border-input bg-background px-3 text-base outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"

export function RentalRequestForm({
  onNavigate,
  pedal,
  today = getBusinessDate(new Date()),
}: {
  onNavigate: (path: string) => void
  pedal: Pedal
  today?: string
}) {
  const { locale, t } = useI18n()
  const queryClient = useQueryClient()
  const [input, setInput] = React.useState<CreateOrderInput>({
    pedalId: pedal.id,
    rentalStartDate: "",
    rentalEndDate: "",
    shippingName: "",
    shippingPhone: "",
    shippingAddress: "",
  })
  const [fieldErrors, setFieldErrors] = React.useState<
    ReturnType<typeof validateRentalRequest>
  >({})
  const preview = calculateOrderPreview(
    pedal.dailyRate,
    pedal.depositAmount,
    input.rentalStartDate,
    input.rentalEndDate
  )
  const createMutation = useMutation({
    mutationFn: (orderInput: CreateOrderInput) => createOrder(orderInput),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order)
      void queryClient.invalidateQueries({ queryKey: orderKeys.list() })
      onNavigate(`/orders/${order.id}`)
    },
  })
  const money = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "CNY",
  })
  const setField = (field: keyof CreateOrderInput, value: string) => {
    setInput((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
  }
  const errorMessage =
    createMutation.error instanceof ApiError &&
    createMutation.error.code === "PEDAL_UNAVAILABLE"
      ? t("orders.pedalUnavailable")
      : createMutation.error instanceof Error
        ? createMutation.error.message
        : t("orders.submitFailed")

  const field = (
    name: keyof Omit<CreateOrderInput, "pedalId">,
    label: string,
    inputElement: React.ReactElement<{
      "aria-describedby"?: string
      "aria-invalid"?: boolean
    }>
  ) => {
    const error = fieldErrors[name]
    const errorId = `${name}-error`

    return (
      <label className="grid gap-2 text-sm font-medium">
        {label}
        {React.cloneElement(inputElement, {
          "aria-describedby": error ? errorId : undefined,
          "aria-invalid": error ? true : undefined,
        })}
        {error ? (
          <span className="text-xs text-destructive" id={errorId}>
            {t(error)}
          </span>
        ) : null}
      </label>
    )
  }

  return (
    <form
      className="grid gap-5 border border-border bg-card p-4 text-card-foreground sm:p-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const errors = validateRentalRequest(input, today)
        setFieldErrors(errors)

        if (Object.keys(errors).length > 0) {
          return
        }

        createMutation.mutate({
          ...input,
          shippingName: input.shippingName.trim(),
          shippingPhone: input.shippingPhone.trim(),
          shippingAddress: input.shippingAddress.trim(),
        })
      }}
    >
      <div>
        <h2 className="text-lg font-semibold">{t("orders.requestTitle")}</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {t("orders.pendingNotice")}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {field(
          "rentalStartDate",
          t("orders.startDate"),
          <input
            className={fieldClassName}
            min={today}
            name="rentalStartDate"
            onChange={(event) =>
              setField("rentalStartDate", event.target.value)
            }
            type="date"
            value={input.rentalStartDate}
          />
        )}
        {field(
          "rentalEndDate",
          t("orders.endDate"),
          <input
            className={fieldClassName}
            min={input.rentalStartDate || today}
            name="rentalEndDate"
            onChange={(event) => setField("rentalEndDate", event.target.value)}
            type="date"
            value={input.rentalEndDate}
          />
        )}
      </div>

      {preview ? (
        <dl className="grid grid-cols-2 border border-border text-sm sm:grid-cols-4">
          {[
            [
              t("orders.rentalDays"),
              t("orders.days", { count: preview.rentalDays }),
            ],
            [t("orders.rent"), money.format(Number(preview.subtotalAmount))],
            [t("orders.deposit"), money.format(Number(preview.depositAmount))],
            [
              t("orders.totalDue"),
              money.format(Number(preview.totalDueAmount)),
            ],
          ].map(([label, value]) => (
            <div
              className="border-b border-border p-3 last:border-b-0 sm:border-r sm:border-b-0 sm:last:border-r-0"
              key={label}
            >
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="mt-1 font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {field(
        "shippingName",
        t("orders.shippingName"),
        <input
          autoComplete="name"
          className={fieldClassName}
          name="shippingName"
          onChange={(event) => setField("shippingName", event.target.value)}
          value={input.shippingName}
        />
      )}
      {field(
        "shippingPhone",
        t("orders.shippingPhone"),
        <input
          autoComplete="tel"
          className={fieldClassName}
          inputMode="tel"
          name="shippingPhone"
          onChange={(event) => setField("shippingPhone", event.target.value)}
          value={input.shippingPhone}
        />
      )}
      {field(
        "shippingAddress",
        t("orders.shippingAddress"),
        <textarea
          autoComplete="street-address"
          className={`${fieldClassName} min-h-24 resize-y py-3`}
          name="shippingAddress"
          onChange={(event) => setField("shippingAddress", event.target.value)}
          value={input.shippingAddress}
        />
      )}

      {createMutation.isError ? (
        <p
          className="border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}

      <Button
        className="h-11"
        disabled={createMutation.isPending}
        type="submit"
      >
        {createMutation.isPending ? t("orders.submitting") : t("orders.submit")}
      </Button>
    </form>
  )
}
