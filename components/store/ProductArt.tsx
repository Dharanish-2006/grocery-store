"use client";

import { useState, type CSSProperties } from "react";
import { productArt } from "@/lib/category-art";

// Shows the product photo if there is one, otherwise a category-tinted tile with a duotone icon.
export function ProductArt({
  name,
  category,
  imageUrl,
  className = "",
}: {
  name: string;
  category: string;
  imageUrl?: string | null;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const { Icon, hue } = productArt(name, category);
  return (
    <div
      className={`tint relative overflow-hidden ${className}`}
      style={{ "--h": hue } as CSSProperties}
    >
      {imageUrl && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
          className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-expo group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          <div className="grid aspect-square w-3/5 place-items-center rounded-full bg-raised/50 transition-transform duration-700 ease-expo group-hover:scale-105">
            <Icon weight="duotone" aria-hidden className="size-1/2" />
          </div>
        </div>
      )}
    </div>
  );
}
