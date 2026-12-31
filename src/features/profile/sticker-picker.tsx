import { useState, type FormEvent } from "react";
import { Sticker as StickerIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api, ApiError } from "@/lib/api";
import { STICKERS, type PublicUser } from "@/lib/api-types";
import { stickerLabels, stickerUrl } from "@/lib/stickers";

export function StickerPicker({
  user,
  onSaved,
}: {
  user: PublicUser;
  onSaved: (user: PublicUser) => void;
}) {
  const [selected, setSelected] = useState(user.sticker);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      onSaved(await api.profile.updateSticker(selected));
      toast.success("Figurinha atualizada.");
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "Não foi possível trocar a figurinha.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <StickerIcon className="h-4 w-4 text-signal" />
          Sua figurinha
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {user.avatarUrl
            ? "Sua foto aparece no lugar da figurinha. Para usar a figurinha, remova a foto."
            : "É assim que a galera vê você nos grupos e nas partidas."}
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <fieldset disabled={saving}>
            <legend className="sr-only">Escolha sua figurinha</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {STICKERS.map((sticker) => (
                <label
                  key={sticker}
                  className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-transparent bg-background p-2 text-center text-sm font-medium transition-colors hover:border-input has-checked:border-foreground has-checked:bg-highlight has-checked:text-highlight-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2"
                >
                  <input
                    type="radio"
                    name="sticker"
                    value={sticker}
                    checked={selected === sticker}
                    onChange={() => setSelected(sticker)}
                    className="sr-only"
                  />
                  <img src={stickerUrl(sticker)} alt="" className="h-20 w-20" />
                  {stickerLabels[sticker]}
                </label>
              ))}
            </div>
          </fieldset>
          <Button type="submit" disabled={saving || selected === user.sticker}>
            {saving ? "Salvando..." : "Usar esta figurinha"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
