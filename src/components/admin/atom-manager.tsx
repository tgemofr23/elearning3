"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Pencil,
  Trash2,
  FileText,
  MessageSquare,
  HelpCircle,
  BookOpen,
  Lightbulb,
  Target,
  Zap,
  Filter,
  Play,
  Headphones,
  Image,
} from "lucide-react";
import { toast } from "sonner";
import type { Competency, AtomType, AtomStatus } from "@/types/database";
import { AtomFormDialog } from "./atom-form-dialog";
import { DeleteConfirmDialog } from "./delete-confirm-dialog";

interface AtomWithCompetency {
  id: string;
  competency_id: string;
  type: AtomType;
  content: Record<string, unknown>;
  difficulty: number;
  duration_seconds: number;
  format: string;
  context_tags: string[];
  cognitive_load: string;
  prerequisites: string[];
  created_by: string;
  status: AtomStatus;
  created_at: string;
  updated_at: string;
  competencies: { title: string } | null;
}

const atomTypeLabels: Record<AtomType, string> = {
  notion: "Notion",
  example: "Exemple",
  counter_example: "Contre-exemple",
  question: "Question",
  case_study: "Cas pratique",
  simulation: "Simulation",
  recall: "Rappel",
  video_capsule: "Vidéo",
  audio_capsule: "Audio",
  image_capsule: "Image",
  real_challenge: "Défi réel",
  conversation: "Conversation",
};

const atomTypeIcons: Record<AtomType, React.ComponentType<{ className?: string }>> = {
  notion: BookOpen,
  example: Lightbulb,
  counter_example: Lightbulb,
  question: HelpCircle,
  case_study: FileText,
  simulation: MessageSquare,
  recall: Zap,
  video_capsule: Play,
  audio_capsule: Headphones,
  image_capsule: Image,
  real_challenge: Target,
  conversation: MessageSquare,
};

const statusLabels: Record<AtomStatus, string> = {
  draft: "Brouillon",
  published: "Publié",
};

const statusColors: Record<AtomStatus, string> = {
  draft: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  published: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
};

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return sec > 0 ? `${min}m${sec}s` : `${min}m`;
}

export function AtomManager() {
  const [atoms, setAtoms] = useState<AtomWithCompetency[]>([]);
  const [competencies, setCompetencies] = useState<Competency[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [editAtom, setEditAtom] = useState<AtomWithCompetency | null>(null);
  const [deleteAtom, setDeleteAtom] = useState<AtomWithCompetency | null>(null);
  const [filterType, setFilterType] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [filterCompetency, setFilterCompetency] = useState<string>("");
  const [filterCourse, setFilterCourse] = useState<string>("");

  const fetchData = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filterType) params.set("type", filterType);
      if (filterStatus) params.set("status", filterStatus);
      if (filterCompetency) params.set("competency_id", filterCompetency);

      const [atomsRes, compRes] = await Promise.all([
        fetch(`/api/atoms?${params}`),
        fetch("/api/competencies"),
      ]);

      if (atomsRes.ok) setAtoms(await atomsRes.json());
      if (compRes.ok) setCompetencies(await compRes.json());
    } catch {
      toast.error("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }, [filterType, filterStatus, filterCompetency]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function handleDelete() {
    if (!deleteAtom) return;
    const res = await fetch(`/api/atoms/${deleteAtom.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Atome supprimé");
      fetchData();
    } else {
      const data = await res.json();
      toast.error(data.error);
    }
    setDeleteAtom(null);
  }

  const courses = competencies.filter((c) => c.level_in_tree === "macro");
  const filteredCompetencies = filterCourse
    ? competencies.filter((c) => c.parent_id === filterCourse)
    : competencies.filter((c) => c.level_in_tree !== "macro");
  const hasFilters = filterType || filterStatus || filterCompetency || filterCourse;

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Contenu</h1>
          <p className="text-sm text-muted-foreground">
            Créez et gérez les atomes d&apos;apprentissage
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" />
          Nouvel atome
        </Button>
      </div>

      {/* Filters */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Filter className="size-4 text-muted-foreground" />
        <select
          value={filterCourse}
          onChange={(e) => {
            setFilterCourse(e.target.value);
            setFilterCompetency("");
          }}
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">Toutes les formations</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {(c.metadata as Record<string, string>)?.course_emoji || "📚"}{" "}
              {(c.metadata as Record<string, string>)?.short_title || c.title}
            </option>
          ))}
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">Tous les types</option>
          {Object.entries(atomTypeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">Tous les statuts</option>
          <option value="draft">Brouillon</option>
          <option value="published">Publié</option>
        </select>
        <select
          value={filterCompetency}
          onChange={(e) => setFilterCompetency(e.target.value)}
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">Toutes les compétences</option>
          {filteredCompetencies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setFilterType("");
              setFilterStatus("");
              setFilterCompetency("");
              setFilterCourse("");
            }}
          >
            Réinitialiser
          </Button>
        )}
      </div>

      {/* Atom list */}
      <div className="mt-4 rounded-xl border bg-card">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            Chargement...
          </div>
        ) : atoms.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-muted-foreground">
            <BookOpen className="size-12 opacity-40" />
            <p>{hasFilters ? "Aucun atome ne correspond aux filtres" : "Aucun atome créé"}</p>
            {!hasFilters && (
              <Button variant="outline" onClick={() => setCreateOpen(true)}>
                <Plus className="size-4" />
                Créer le premier atome
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y">
            {atoms.map((atom) => {
              const Icon = atomTypeIcons[atom.type] || FileText;
              return (
                <div
                  key={atom.id}
                  className="group flex items-center gap-3 px-4 py-3 hover:bg-muted/50"
                >
                  <Icon className="size-5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">
                        {atomTypeLabels[atom.type]}
                      </span>
                      <Badge
                        variant="secondary"
                        className={`text-xs ${statusColors[atom.status]}`}
                      >
                        {statusLabels[atom.status]}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        Diff. {atom.difficulty}/10
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {formatDuration(atom.duration_seconds)}
                      </Badge>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-sm text-muted-foreground">
                      {atom.competencies?.title && (
                        <span>{atom.competencies.title}</span>
                      )}
                      {atom.context_tags.length > 0 && (
                        <span>· {atom.context_tags.join(", ")}</span>
                      )}
                    </div>
                    {/* Content preview */}
                    <p className="mt-1 truncate text-sm text-muted-foreground">
                      {getContentPreview(atom.content)}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setEditAtom(atom)}
                      title="Modifier"
                    >
                      <Pencil className="size-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setDeleteAtom(atom)}
                      title="Supprimer"
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Count */}
      {atoms.length > 0 && (
        <p className="mt-2 text-sm text-muted-foreground">
          {atoms.length} atome{atoms.length > 1 ? "s" : ""}
        </p>
      )}

      {/* Create dialog */}
      <AtomFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        competencies={competencies}
        onSuccess={fetchData}
      />

      {/* Edit dialog */}
      {editAtom && (
        <AtomFormDialog
          open={!!editAtom}
          onOpenChange={(open) => !open && setEditAtom(null)}
          atom={editAtom}
          competencies={competencies}
          onSuccess={fetchData}
        />
      )}

      {/* Delete confirm */}
      {deleteAtom && (
        <DeleteConfirmDialog
          open={!!deleteAtom}
          onOpenChange={(open) => !open && setDeleteAtom(null)}
          title={`${atomTypeLabels[deleteAtom.type]} (${deleteAtom.competencies?.title || ""})`}
          hasChildren={false}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

function getContentPreview(content: Record<string, unknown>): string {
  if (typeof content === "string") return content;
  // Try common content fields
  const preview =
    (content.question as string) ||
    (content.explanation as string) ||
    (content.scenario as string) ||
    (content.prompt as string) ||
    (content.mission as string) ||
    (content.system_prompt as string) ||
    "";
  return preview.substring(0, 150);
}
