import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { resolveApiAssetUrl } from "@/lib/api";
import type { UserSummary } from "@/lib/api-types";
import { stickerUrl } from "@/lib/stickers";
import { cn } from "@/lib/utils";

/** Mostra a foto da pessoa ou, sem foto, a figurinha. Decorativo: o nome fica sempre ao lado. */
export function PersonAvatar({
  person,
  sleeping = false,
  className,
}: {
  person: Pick<UserSummary, "avatarUrl" | "sticker">;
  sleeping?: boolean;
  className?: string;
}) {
  return (
    <Avatar className={cn("overflow-visible rounded-none", className)}>
      <AvatarImage
        src={resolveApiAssetUrl(person.avatarUrl)}
        alt=""
        className="rounded-full border-2 border-white object-cover"
      />
      <AvatarFallback className="rounded-none bg-transparent">
        <img src={stickerUrl(person.sticker, { sleeping })} alt="" className="h-full w-full" />
      </AvatarFallback>
    </Avatar>
  );
}
