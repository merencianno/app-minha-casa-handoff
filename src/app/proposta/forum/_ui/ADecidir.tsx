"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/* Rótulo discreto nas frases em que a copy literal contradiz o código (modelo-do-codigo.md §7,
   "Inconsistências"). A copy fica literal; o dono decide. */
export function ADecidir({ nota }: { nota: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`A decidir: ${nota}`}
          className="ml-1.5 inline-flex h-[18px] translate-y-[-1px] items-center rounded-full border border-dashed border-[#b08a2e]/60 bg-[#f4ead2] px-1.5 dark:border-[#e3c88f]/50 dark:bg-[#e3c88f]/10 dark:text-[#e3c88f] align-middle font-sans text-[10.5px] leading-none font-medium tracking-normal text-[#7e5f26] not-italic"
        >
          a decidir
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-72 text-[12.5px] leading-snug">
        {nota}
      </TooltipContent>
    </Tooltip>
  );
}
