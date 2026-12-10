"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-[18px] text-semantic-up" />
        ),
        info: (
          <InfoIcon className="size-[18px] text-primary" />
        ),
        warning: (
          <TriangleAlertIcon className="size-[18px] text-accent-yellow" />
        ),
        error: (
          <OctagonXIcon className="size-[18px] text-semantic-down" />
        ),
        loading: (
          <Loader2Icon className="size-[18px] animate-spin text-body-text" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "16px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast !gap-3 !px-4 !py-3.5 !text-sm !shadow-lg",
          title: "!font-medium !text-ink",
          description: "!text-body-text",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
