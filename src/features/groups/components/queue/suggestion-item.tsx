import { PersonAvatar } from "@/components/person-avatar";
import type { Group, QueueItem } from "@/lib/api-types";
import { QueueItemActions } from "./queue-item-actions";

export function SuggestionItem({ item, group }: { item: QueueItem; group: Group }) {
  return (
    <li>
      <article
        aria-label={`Jogo na fila: ${item.game.title}`}
        className="flex flex-wrap items-center gap-3 rounded-2xl bg-card p-3"
      >
        <PersonAvatar person={item.suggestedBy} className="h-11 w-11" />
        <div className="min-w-0 flex-1 basis-40">
          <h3 className="break-words text-lg font-bold leading-tight">{item.game.title}</h3>
          <p className="text-sm text-muted-foreground">
            Sugerido por {item.suggestedBy.name} · {item.game.platforms.join(", ")}
          </p>
        </div>
        <QueueItemActions group={group} item={item} />
      </article>
    </li>
  );
}
