"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import type { Competency, CompetencyLevel } from "@/types/database";

interface CompetencyFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  competency?: Competency; // If editing
  parentId?: string; // If creating a child
  allCompetencies: Competency[];
  onSuccess: () => void;
}

export function CompetencyFormDialog({
  open,
  onOpenChange,
  competency,
  parentId,
  allCompetencies,
  onSuccess,
}: CompetencyFormDialogProps) {
  const isEditing = !!competency;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [levelInTree, setLevelInTree] = useState<CompetencyLevel>("leaf");
  const [selectedParentId, setSelectedParentId] = useState<string>("");
  const [tagsInput, setTagsInput] = useState("");
  const [diffMin, setDiffMin] = useState("1");
  const [diffMax, setDiffMax] = useState("5");
  const [saving, setSaving] = useState(false);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      if (competency) {
        setTitle(competency.title);
        setDescription(competency.description);
        setLevelInTree(competency.level_in_tree);
        setSelectedParentId(competency.parent_id || "");
        setTagsInput(competency.tags.join(", "));
        setDiffMin(String(competency.difficulty_range[0]));
        setDiffMax(String(competency.difficulty_range[1]));
      } else {
        setTitle("");
        setDescription("");
        setLevelInTree(parentId ? "sub" : "macro");
        setSelectedParentId(parentId || "");
        setTagsInput("");
        setDiffMin("1");
        setDiffMax("5");
      }
    }
  }, [open, competency, parentId]);

  // Filter out current competency and its descendants from parent options
  const availableParents = allCompetencies.filter((c) => {
    if (!competency) return true;
    // Can't be its own parent
    if (c.id === competency.id) return false;
    // Can't select a descendant as parent (prevent cycles)
    let current: Competency | undefined = c;
    while (current) {
      if (current.parent_id === competency.id) return false;
      current = allCompetencies.find((p) => p.id === current!.parent_id);
    }
    return true;
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Le titre est requis");
      return;
    }

    setSaving(true);
    const body = {
      title: title.trim(),
      description: description.trim(),
      level_in_tree: levelInTree,
      parent_id: selectedParentId || null,
      tags: tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      difficulty_range: [parseInt(diffMin) || 1, parseInt(diffMax) || 5],
    };

    try {
      const url = isEditing
        ? `/api/competencies/${competency.id}`
        : "/api/competencies";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        toast.success(
          isEditing ? "Compétence modifiée" : "Compétence créée"
        );
        onOpenChange(false);
        onSuccess();
      } else {
        const data = await res.json();
        toast.error(data.error || "Erreur");
      }
    } catch {
      toast.error("Erreur réseau");
    } finally {
      setSaving(false);
    }
  }

  const dialogTitle = isEditing
    ? "Modifier la compétence"
    : parentId
      ? "Ajouter une sous-compétence"
      : "Nouvelle compétence";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Modifiez les informations de cette compétence."
              : "Remplissez les informations pour créer une nouvelle compétence."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="comp-title">Titre *</Label>
            <Input
              id="comp-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Rédiger un prompt clair"
              autoFocus
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="comp-desc">Description</Label>
            <Textarea
              id="comp-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Décrivez cette compétence..."
              rows={3}
            />
          </div>

          {/* Level */}
          <div className="space-y-1.5">
            <Label htmlFor="comp-level">Niveau dans l&apos;arbre</Label>
            <select
              id="comp-level"
              value={levelInTree}
              onChange={(e) =>
                setLevelInTree(e.target.value as CompetencyLevel)
              }
              className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="macro">Macro (compétence principale)</option>
              <option value="sub">Sous-compétence</option>
              <option value="leaf">Feuille (compétence atomique)</option>
            </select>
          </div>

          {/* Parent */}
          <div className="space-y-1.5">
            <Label htmlFor="comp-parent">Compétence parente</Label>
            <select
              id="comp-parent"
              value={selectedParentId}
              onChange={(e) => setSelectedParentId(e.target.value)}
              className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="">Aucune (racine)</option>
              {availableParents.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty range */}
          <div className="flex gap-4">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="comp-diff-min">Difficulté min</Label>
              <Input
                id="comp-diff-min"
                type="number"
                min="1"
                max="10"
                value={diffMin}
                onChange={(e) => setDiffMin(e.target.value)}
              />
            </div>
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="comp-diff-max">Difficulté max</Label>
              <Input
                id="comp-diff-max"
                type="number"
                min="1"
                max="10"
                value={diffMax}
                onChange={(e) => setDiffMax(e.target.value)}
              />
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <Label htmlFor="comp-tags">Tags (séparés par des virgules)</Label>
            <Input
              id="comp-tags"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Ex: prompt, rédaction, débutant"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving
                ? "Enregistrement..."
                : isEditing
                  ? "Enregistrer"
                  : "Créer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
