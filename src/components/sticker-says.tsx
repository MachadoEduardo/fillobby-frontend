import type { ReactNode } from "react";
import type { Sticker } from "@/lib/api-types";
import { stickerUrl } from "@/lib/stickers";

/** Quem fala pelo app. A mesma pessoa em todas as telas, para o app ter uma voz só. */
const HOST: Sticker = "support";

export function StickerSays({
  sleeping = false,
  children,
}: {
  sleeping?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex items-end gap-3">
      <img src={stickerUrl(HOST, { sleeping })} alt="" className="sticker-on h-20 w-20 shrink-0" />
      <div className="min-w-0 flex-1 break-words rounded-3xl rounded-bl-sm bg-muted px-4 py-3 text-left">
        {children}
      </div>
    </div>
  );
}
