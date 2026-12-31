import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { VotersDialog } from "@/features/groups/components/people-roster";
import { QueueItemActions } from "./queue-item-actions";
import { QUEUE_STATUS_LABEL } from "@/lib/api";
import type { Group, QueueItem } from "@/lib/api-types";

export function QueueItemCard({
  item,
  group,
  position,
}: {
  item: QueueItem;
  group: Group;
  position: number;
}) {
  return (
    <Card role="article" aria-label={`Jogo na fila: ${item.game.title}`}>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold">
              {position}. {item.game.title}
            </h3>
            <p className="text-xs text-muted-foreground">Sugerido por {item.suggestedBy.name}</p>
          </div>
          <Badge variant="secondary">{QUEUE_STATUS_LABEL[item.status]}</Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          {item.game.platforms.map((platform) => (
            <Badge key={platform} variant="outline">
              {platform}
            </Badge>
          ))}
        </div>
        <VotersDialog
          groupId={group.id}
          itemId={item.id}
          gameTitle={item.game.title}
          voteCount={item.voteCount}
        />
        <QueueItemActions group={group} item={item} />
      </CardContent>
    </Card>
  );
}
