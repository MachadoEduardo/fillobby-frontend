import type { Group, QueueItem, VotingRound } from "@/lib/api-types";
import { leadersOf } from "./queue-voting";
import { RoundControls } from "./voting-rounds";
import { VotingItem } from "./voting-item";

export function OpenVoting({
  group,
  items,
  round,
  onRoundChange,
}: {
  group: Group;
  items: QueueItem[];
  round: VotingRound | undefined;
  onRoundChange: () => void;
}) {
  const isAdmin = group.role === "OWNER" || group.role === "ADMIN";
  const leaders = leadersOf(items);
  const mostVotes = Math.max(0, ...items.map((item) => item.voteCount));

  return (
    <section
      aria-labelledby="open-voting-title"
      className="voting-page space-y-3 rounded-3xl bg-highlight p-4 text-foreground sm:p-6"
    >
      <div>
        <h2 id="open-voting-title" className="text-2xl font-extrabold tracking-tight">
          Votação aberta
        </h2>
        <p className="text-sm">Vote em todos os jogos que você toparia.</p>
      </div>
      <ul className="space-y-2">
        {items.map((item) => (
          <VotingItem
            key={item.id}
            item={item}
            groupId={group.id}
            mostVotes={mostVotes}
            leaderLabel={
              leaders.includes(item.id)
                ? leaders.length > 1
                  ? "Empatado na frente"
                  : "Na frente"
                : undefined
            }
          />
        ))}
      </ul>
      {isAdmin && round && (
        <RoundControls groupId={group.id} round={round} onChange={onRoundChange} />
      )}
      {!isAdmin && <p className="text-sm">Quem organiza o grupo encerra a votação.</p>}
    </section>
  );
}
