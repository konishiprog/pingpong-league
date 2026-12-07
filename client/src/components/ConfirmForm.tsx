"use client";

import type { ComponentProps, FormEvent } from "react";

export function ConfirmForm({
  confirmMessage,
  ...formProps
}: ComponentProps<"form"> & { confirmMessage: string | null }) {
  const confirmSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (confirmMessage && !window.confirm(confirmMessage)) event.preventDefault();
  };

  return <form {...formProps} onSubmit={confirmSubmit} />;
}
