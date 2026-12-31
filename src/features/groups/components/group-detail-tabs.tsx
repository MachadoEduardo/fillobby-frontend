import type { Group } from "@/lib/api-types";
import { useEffect, useRef } from "react";
import type { GroupSearch } from "@/features/groups/group-detail-page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HistoryTab } from "@/features/groups/components/history/history-tab";
import { MembersTab } from "@/features/groups/components/members/members-tab";
import { QueueTab } from "@/features/groups/components/queue/queue-tab";
import { GameSessionsTab } from "@/features/game-sessions/game-sessions-tab";
import { SettingsTab } from "@/features/groups/components/settings/settings-tab";

const TAB_TRIGGER_CLASS =
  "min-w-11 shrink-0 rounded-none border-b-2 border-transparent px-2 py-3 data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none";

export function GroupDetailTabs({
  group,
  search,
  onSearchChange,
}: {
  group: Group;
  search: GroupSearch;
  onSearchChange: (patch: Partial<GroupSearch>, replace?: boolean) => void;
}) {
  const canManageGroup = group.role === "OWNER" || group.role === "ADMIN";
  const activeTab = search.tab ?? "queue";
  const queueTab = useRef<HTMLButtonElement>(null);
  const visibleActiveTab = !canManageGroup && activeTab === "settings" ? "queue" : activeTab;

  useEffect(() => {
    if (!canManageGroup && activeTab === "settings") onSearchChange({ tab: undefined }, true);
  }, [activeTab, canManageGroup, onSearchChange]);

  return (
    <Tabs
      value={visibleActiveTab}
      onValueChange={(value) =>
        onSearchChange({ tab: value === "queue" ? undefined : (value as GroupSearch["tab"]) })
      }
    >
      <TabsList
        aria-label="Seções do grupo"
        className="sticky top-(--safe-top) z-10 h-auto w-full justify-start gap-3 overflow-x-auto rounded-none border-b bg-background/95 p-0 backdrop-blur"
      >
        <TabsTrigger ref={queueTab} value="queue" className={TAB_TRIGGER_CLASS}>
          Fila
        </TabsTrigger>
        <TabsTrigger value="sessions" className={TAB_TRIGGER_CLASS}>
          Partidas
        </TabsTrigger>
        <TabsTrigger value="members" className={TAB_TRIGGER_CLASS}>
          Membros
        </TabsTrigger>
        <TabsTrigger value="history" className={TAB_TRIGGER_CLASS}>
          Histórico
        </TabsTrigger>
        {canManageGroup && (
          <TabsTrigger value="settings" className={TAB_TRIGGER_CLASS}>
            Configurações
          </TabsTrigger>
        )}
      </TabsList>

      <TabsContent value="queue" className="mt-4 short:mt-2 md:mt-6">
        {visibleActiveTab === "queue" && <QueueTab group={group} />}
      </TabsContent>
      <TabsContent value="sessions" className="mt-4 short:mt-2 md:mt-6">
        {visibleActiveTab === "sessions" && (
          <GameSessionsTab
            group={group}
            page={search.sessionPage ?? 1}
            onPageChange={(page) => onSearchChange({ sessionPage: page === 1 ? undefined : page })}
            // A aba abre ao receber o foco, que assim não se perde com o botão que some.
            onOpenQueue={() => queueTab.current?.focus()}
          />
        )}
      </TabsContent>
      <TabsContent value="members" className="mt-4 md:mt-6">
        {visibleActiveTab === "members" && <MembersTab group={group} />}
      </TabsContent>
      <TabsContent value="history" className="mt-4 md:mt-6">
        {visibleActiveTab === "history" && (
          <HistoryTab group={group} search={search} onSearchChange={onSearchChange} />
        )}
      </TabsContent>
      {canManageGroup && (
        <TabsContent value="settings" className="mt-4 md:mt-6">
          {visibleActiveTab === "settings" && <SettingsTab group={group} />}
        </TabsContent>
      )}
    </Tabs>
  );
}
