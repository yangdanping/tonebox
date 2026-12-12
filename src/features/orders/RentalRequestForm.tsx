import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { ApiError } from "@/api/http"
import { Button } from "@/components/ui/button"
import { getPedalAvailability } from "@/features/pedals/api"
import type { Pedal } from "@/features/pedals/pedals.types"
import { useI18n } from "@/i18n/useI18n"
import { preserveLocale } from "@/lib/navigation"

import { createOrder } from "./api"
import {
  calculateOrderPreview,
  getBusinessDate,
  validateRentalRequest,
} from "./order-preview"
import type { CreateOrderInput } from "./orders.types"
import { orderKeys } from "./queries"
import { RentalAmounts } from "./RentalAmounts"

const fieldClassName =
  "w-full min-w-0 min-h-11 border border-input bg-background px-3 text-base outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"

function RentalAvailability({ input }: { input: CreateOrderInput }) {
  const { t } = useI18n()
  const { pedalId, rentalStartDate: start, rentalEndDate: end } = input
  const availability = useQuery({
    queryKey: ["pedals", "availability", pedalId, start, end],
    queryFn: ({ signal }) =>
      getPedalAvailability(pedalId, start, end, { signal }),
    retry: false,
    refetchOnWindowFocus: true,
  })
  if (availability.isFetching || availability.isPending)
    return t("orders.checkingAvailability")
  if (availability.isError) return t("orders.availabilityFailed")

  const count = availability.data.availableCount
  return count === 0
    ? t("orders.noneAvailable")
    : t("orders.availableForDates", { count })
}

export function RentalRequestForm({
  onNavigate,
  pedal,
  today = getBusinessDate(new Date()),
}: {
  onNavigate: (path: string) => void
  pedal: Pedal
  today?: string
}) {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const [input, setInput] = React.useState<CreateOrderInput>({
    pedalId: pedal.id,
    rentalStartDate: "",
    rentalEndDate: "",
    shippingName: "",
    shippingPhone: "",
    shippingAddress: "",
  })
  const [submitted, setSubmitted] = React.useState(false)
  const errors = submitted ? validateRentalRequest(input, today) : {}
  const preview =
    input.rentalStartDate >= today &&
    calculateOrderPreview(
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
      onNavigate(preserveLocale(`/orders/${order.id}`))
    },
  })
  const errorMessage =
    createMutation.error instanceof ApiError &&
    createMutation.error.code === "PEDAL_UNAVAILABLE"
      ? t("orders.pedalUnavailable")
      : t("orders.submitFailed")

  function field(
    name: keyof Omit<CreateOrderInput, "pedalId">,
    label: string,
    options: {
      type?: "date" | "tel"
      min?: string
      maxLength?: number
      autoComplete?: string
    }
  ) {
    const error = errors[name]
    const errorId = `${name}-error`
    const props = {
      name,
      required: true,
      value: input[name],
      "aria-describedby": error ? errorId : undefined,
      "aria-invalid": error ? true : undefined,
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
      ) => {
        setInput({ ...input, [name]: event.target.value })
      },
    }

    return (
      <label className="grid min-w-0 gap-1.5 text-sm font-medium">
        {label}
        {name === "shippingAddress" ? (
          <textarea
            {...props}
            {...options}
            className={`${fieldClassName} min-h-20 resize-y py-3`}
          />
        ) : (
          <input {...props} {...options} className={fieldClassName} />
        )}
        {error && (
          <span className="text-xs text-destructive" id={errorId}>
            {t(error)}
          </span>
        )}
      </label>
    )
  }

  return (
    <form
      className="grid min-w-0 gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        if (createMutation.isPending) return
        setSubmitted(true)
        const firstError = Object.keys(validateRentalRequest(input, today))[0]
        if (firstError) {
          const invalid = event.currentTarget.elements.namedItem(firstError)
          if (invalid instanceof HTMLElement) invalid.focus()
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

      <div className="grid gap-4 min-[380px]:grid-cols-2">
        {field("rentalStartDate", t("orders.startDate"), {
          type: "date",
          min: today,
        })}
        {field("rentalEndDate", t("orders.endDate"), {
          type: "date",
          min: input.rentalStartDate > today ? input.rentalStartDate : today,
        })}
      </div>

      <div aria-live="polite" aria-atomic="true" className="empty:hidden">
        {preview && (
          <>
            <p className="mb-2 text-sm font-medium">
              <RentalAvailability input={input} />
            </p>
            <RentalAmounts amounts={preview} />
          </>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {field("shippingName", t("orders.shippingName"), {
          autoComplete: "name",
          maxLength: 80,
        })}
        {field("shippingPhone", t("orders.shippingPhone"), {
          autoComplete: "tel",
          type: "tel",
          maxLength: 30,
        })}
      </div>
      {field("shippingAddress", t("orders.shippingAddress"), {
        autoComplete: "street-address",
        maxLength: 300,
      })}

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
