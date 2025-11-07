
"use client";

import { useMemo } from "react";
import type { SimEvent, SimData } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface AddressBreakdownProps {
  event: SimEvent;
  config: SimData["meta"]["cache_config"];
}

// Helper to calculate log base 2
const log2 = (n: number) => n === 0 ? 0 : Math.log2(n);

export default function AddressBreakdown({ event, config }: AddressBreakdownProps) {
  const breakdown = useMemo(() => {
    const { addr } = event;
    const { L1 } = config; // Breakdown is based on L1

    const offsetBits = log2(L1.block_size);
    const indexBits = log2(L1.sets);
    const tagBits = 32 - offsetBits - indexBits; // Assuming 32-bit address for simplicity

    const addrBinary = addr.toString(2).padStart(32, '0');

    const tag = addrBinary.substring(0, tagBits);
    const index = addrBinary.substring(tagBits, tagBits + indexBits);
    const offset = addrBinary.substring(tagBits + indexBits);

    const indexValue = parseInt(index, 2);

    return {
      binary: addrBinary,
      tag,
      index,
      offset,
      tagBits,
      indexBits,
      offsetBits,
      indexValue,
    };
  }, [event, config]);

  return (
    <div className="rounded-md border bg-muted/50 p-4 font-code">
      <h4 className="mb-4 text-center font-sans font-medium text-sm">Address Breakdown (L1 Cache)</h4>
      <div className="flex flex-col items-center gap-4">
         <div className="flex w-full justify-center overflow-hidden rounded-md bg-background text-sm">
            <div className="flex flex-col items-center border-r-2 border-dashed border-blue-400 px-3 py-2 text-blue-300">
                <span className="break-all">{breakdown.tag}</span>
                <span className="mt-2 text-xs text-muted-foreground">Tag ({breakdown.tagBits} bits)</span>
            </div>
            <div className="flex flex-col items-center border-r-2 border-dashed border-green-400 px-3 py-2 text-green-300">
                <span className="break-all">{breakdown.index}</span>
                <span className="mt-2 text-xs text-muted-foreground">Index ({breakdown.indexBits} bits)</span>
            </div>
            <div className="flex flex-col items-center px-3 py-2 text-yellow-300">
                <span className="break-all">{breakdown.offset}</span>
                <span className="mt-2 text-xs text-muted-foreground">Offset ({breakdown.offsetBits} bits)</span>
            </div>
        </div>
        <p className="text-xs text-muted-foreground">
            Address <span className="text-foreground">0x{event.addr.toString(16)}</span> maps to Set <span className="text-foreground">{breakdown.indexValue}</span>
        </p>
      </div>
    </div>
  );
}
