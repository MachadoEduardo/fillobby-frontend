import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Plus, Search } from "lucide-react";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { StickerSays } from "@/components/sticker-says";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { GameForm } from "@/features/games/components/game-form";
import { getSaveGameErrorMessage } from "@/features/games/game-errors";
import type { GameFormValues } from "@/features/games/types";
import {
  getGroupActionErrorMessage,
  getGroupLoadErrorMessage,
} from "@/features/groups/group-errors";
import { api, ApiError } from "@/lib/api";
import type { Game, QueueItem } from "@/lib/api-types";
import { queryKeys } from "@/lib/query-keys";
import { CatalogOption } from "./catalog-option";
import { ReturnedGame } from "./returned-game";
import { gameToCreate, queueLabels } from "./suggest-game";

type SuggestGameDialogProps = {
  groupId: string;
  queueItems: QueueItem[];
  triggerVariant?: ButtonProps["variant"];
};

export function SuggestGameDialog({
  groupId,
  queueItems,
  triggerVariant = "default",
}: SuggestGameDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant={triggerVariant}>
          <Plus /> Sugerir jogo
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-w-lg flex-col gap-0 overflow-hidden bg-card p-0 max-sm:h-[calc(100dvh-2rem)]">
        <SuggestGame
          groupId={groupId}
          queueItems={queueItems}
          open={open}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function SuggestGame({
  groupId,
  queueItems,
  open,
  onDone,
}: {
  groupId: string;
  queueItems: QueueItem[];
  open: boolean;
  onDone: () => void;
}) {
  const [search, setSearch] = useState("");
  const [newTitle, setNewTitle] = useState<string | null>(null);
  const [returnedGame, setReturnedGame] = useState<Game | null>(null);
  const [operationError, setOperationError] = useState("");
  const queryClient = useQueryClient();

  // O envio continua depois de fechar: a resposta não pode mexer no diálogo aberto de novo.
  const isOpen = useRef(open);
  useEffect(() => {
    isOpen.current = open;
    return () => {
      isOpen.current = false;
    };
  }, [open]);

  function showError(message: string, messageWhenClosed: string) {
    if (isOpen.current) setOperationError(message);
    else toast.error(messageWhenClosed);
  }

  const suggestGame = useMutation({
    mutationFn: (game: { id: string; title: string }) => api.queue.create(groupId, game.id),
    onSuccess: (_item, game) => {
      toast.success(`Boa! ${game.title} está nas sugestões.`);
      if (isOpen.current) onDone();
    },
    onError: (error, game) => {
      const message = getGroupActionErrorMessage(
        error,
        "Não foi possível sugerir o jogo agora. Tente novamente em alguns instantes.",
      );
      showError(message, `${game.title} não entrou nas sugestões. ${message}`);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.queue.list(groupId) }),
  });

  const createGame = useMutation({
    mutationFn: (values: GameFormValues) => api.games.create(values),
    onSuccess: ({ game, reactivated }) => {
      // Se a sugestão falhar, a pessoa volta para a busca com o jogo já cadastrado à mão.
      setSearch(game.title);
      setNewTitle(null);
      if (!reactivated) suggestGame.mutate(game);
      else if (isOpen.current) setReturnedGame(game);
      else toast.info(`${game.title} já tinha cadastro e voltou ao catálogo. Falta sugerir.`);
    },
    onError: (error, values) => {
      if (!(error instanceof ApiError) || error.code !== "GAME_ALREADY_EXISTS") {
        const message = getSaveGameErrorMessage(error);
        showError(message, `${values.title} não foi cadastrado. ${message}`);
        return;
      }
      setSearch(values.title);
      setNewTitle(null);
      showError(
        "Esse jogo já está no catálogo. É só tocar nele para sugerir.",
        `${values.title} já está no catálogo. Falta sugerir.`,
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.games.root() }),
  });

  const isBusy = createGame.isPending || suggestGame.isPending;

  if (newTitle !== null)
    return (
      <div className="overflow-y-auto">
        <DialogHeader className="px-6 pb-1 pt-6">
          <DialogTitle className="text-2xl">Novo jogo</DialogTitle>
          <DialogDescription>Ele entra no catálogo e já vai para as sugestões.</DialogDescription>
        </DialogHeader>
        <GameForm
          compact
          initial={{
            title: newTitle,
            platforms: [],
            maxPlayers: null,
            coverUrl: null,
            description: null,
          }}
          submitting={isBusy}
          submitLabel="Cadastrar e sugerir"
          pendingLabel="Sugerindo..."
          operationError={operationError}
          onChange={() => setOperationError("")}
          onBack={() => {
            setOperationError("");
            setNewTitle(null);
          }}
          onSubmit={(values) => {
            setOperationError("");
            createGame.mutate(values);
          }}
        />
      </div>
    );

  if (returnedGame)
    return (
      <ReturnedGame
        game={returnedGame}
        onSuggest={() => {
          setReturnedGame(null);
          suggestGame.mutate(returnedGame);
        }}
        onBack={() => {
          setReturnedGame(null);
          setSearch("");
        }}
      />
    );

  return (
    <>
      <DialogHeader className="px-6 pb-4 pt-6">
        <DialogTitle className="text-2xl">Qual jogo você quer jogar?</DialogTitle>
        <DialogDescription className="sr-only">
          Busque no catálogo ou cadastre um jogo novo.
        </DialogDescription>
      </DialogHeader>
      <div className="relative mx-6 mb-3">
        <label htmlFor="suggest-game-search" className="sr-only">
          Buscar jogo por título
        </label>
        <Search
          aria-hidden
          className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id="suggest-game-search"
          type="search"
          autoComplete="off"
          maxLength={120}
          placeholder="Nome do jogo"
          value={search}
          className="bg-background pl-10"
          disabled={isBusy}
          onChange={(event) => {
            setSearch(event.target.value);
            setOperationError("");
          }}
        />
      </div>
      {operationError && (
        <div
          role="alert"
          className="mx-6 mb-3 flex gap-3 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-foreground"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <p>{operationError}</p>
        </div>
      )}
      <CatalogResults
        search={search}
        labels={queueLabels(queueItems)}
        pendingGameId={suggestGame.isPending ? suggestGame.variables.id : undefined}
        disabled={isBusy}
        onSuggest={(game) => {
          setOperationError("");
          suggestGame.mutate(game);
        }}
        onCreate={(title) => {
          setOperationError("");
          setNewTitle(title);
        }}
      />
    </>
  );
}

function CatalogResults({
  search,
  labels,
  pendingGameId,
  disabled,
  onSuggest,
  onCreate,
}: {
  search: string;
  labels: Map<string, string>;
  pendingGameId: string | undefined;
  disabled: boolean;
  onSuggest: (game: { id: string; title: string }) => void;
  onCreate: (title: string) => void;
}) {
  const deferredSearch = useDeferredValue(search.trim());
  const { data, error, isLoading, isPlaceholderData, refetch } = useQuery({
    queryKey: queryKeys.games.list({ search: deferredSearch, page: 1 }),
    queryFn: () => api.games.list({ search: deferredSearch || undefined, limit: 30 }),
    placeholderData: (previousData) => previousData,
  });

  if (isLoading)
    return (
      <div aria-label="Carregando jogos" aria-busy="true" className="space-y-2 px-6 pb-6">
        {[0, 1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-14 w-full rounded-2xl" />
        ))}
      </div>
    );

  if (error && !data)
    return (
      <div role="alert" className="space-y-3 px-6 pb-6 text-sm">
        <p>{getGroupLoadErrorMessage(error, "jogos")}</p>
        <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
          Tentar novamente
        </Button>
      </div>
    );

  const games = data?.games ?? [];
  // Resultado de uma busca anterior não diz se o que está digitado agora existe.
  const isCurrent = !isPlaceholderData && deferredSearch === search.trim();
  const newTitle = isCurrent ? gameToCreate(search, games) : null;
  const hiddenGames = (data?.meta.total ?? 0) - games.length;

  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-6">
      {games.length > 0 && (
        <ul className="space-y-1">
          {games.map((game) => (
            <CatalogOption
              key={game.id}
              game={game}
              queueLabel={labels.get(game.id)}
              pending={pendingGameId === game.id}
              disabled={disabled}
              onSuggest={() => onSuggest(game)}
            />
          ))}
        </ul>
      )}
      {hiddenGames > 0 && (
        <p className="px-2 text-sm text-muted-foreground">
          Tem mais {hiddenGames} no catálogo. Digite o nome para achar.
        </p>
      )}
      {games.length === 0 && isCurrent && (
        <div role="status" className="px-2">
          <StickerSays>
            {newTitle ? (
              <>
                Esse eu ainda não conheço! Me diz onde dá para jogar{" "}
                <strong className="font-bold">{newTitle}</strong>?
              </>
            ) : (
              "O catálogo está vazio. Digite o nome de um jogo e a gente começa por ele."
            )}
          </StickerSays>
        </div>
      )}
      {newTitle && (
        <div className="px-2">
          <Button
            type="button"
            variant={games.length === 0 ? "default" : "outline"}
            className="h-auto min-h-12 w-full whitespace-normal break-words py-2"
            disabled={disabled}
            onClick={() => onCreate(newTitle)}
          >
            <Plus /> Cadastrar “{newTitle}”
          </Button>
        </div>
      )}
    </div>
  );
}
