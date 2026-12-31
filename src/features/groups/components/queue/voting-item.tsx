import { VotersDialog } from "@/features/groups/components/people-roster";
import { useQueueItemActions } from "@/features/groups/hooks/use-queue-item-actions";
import type { QueueItem } from "@/lib/api-types";
import { VoteButton } from "./vote-button";

export function VotingItem({
  item,
  groupId,
  mostVotes,
  leaderLabel,
}: {
  item: QueueItem;
  groupId: string;
  mostVotes: number;
  leaderLabel?: string;
}) {
  const { voted, voteCount, votePending, toggleVote } = useQueueItemActions(groupId, item);

  return (
    <li>
      <article
        aria-label={`Jogo na fila: ${item.game.title}`}
        className="relative overflow-hidden rounded-2xl bg-background p-3 pb-4"
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="break-words text-lg font-bold leading-tight">{item.game.title}</h3>
            <div className="flex flex-wrap items-center gap-x-2">
              <VotersDialog
                groupId={groupId}
                itemId={item.id}
                gameTitle={item.game.title}
                voteCount={voteCount}
              />
              {leaderLabel && <span className="text-sm font-bold">{leaderLabel}</span>}
            </div>
          </div>
          <VoteButton
            gameTitle={item.game.title}
            voted={voted}
            pending={votePending}
            onToggle={toggleVote}
          />
        </div>
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-1.5 origin-left bg-primary transition-transform duration-300"
          style={{ transform: `scaleX(${voteCount / Math.max(1, mostVotes, voteCount)})` }}
        />
      </article>
    </li>
  );
}
