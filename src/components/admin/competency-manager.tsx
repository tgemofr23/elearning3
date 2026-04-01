"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  ChevronRight,
  ChevronDown,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  FolderTree,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import type { Competency, CompetencyLevel } from "@/types/database";
import { CompetencyFormDialog } from "./competency-form-dialog";
import { DeleteConfirmDialog } from "./delete-confirm-dialog";

interface TreeNode extends Competency {
  children: TreeNode[];
}

function buildTree(competencies: Competency[]): TreeNode[] {
  const map = new Map<string, TreeNode>();
  const roots: TreeNode[] = [];

  // Create nodes
  for (const c of competencies) {
    map.set(c.id, { ...c, children: [] });
  }

  // Build tree
  for (const node of map.values()) {
    if (node.parent_id && map.has(node.parent_id)) {
      map.get(node.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  // Sort children by order_index
  const sortChildren = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => a.order_index - b.order_index);
    for (const node of nodes) {
      sortChildren(node.children);
    }
  };
  sortChildren(roots);

  return roots;
}

const levelLabels: Record<CompetencyLevel, string> = {
  macro: "Macro",
  sub: "Sous-comp.",
  leaf: "Feuille",
};

const levelColors: Record<CompetencyLevel, string> = {
  macro: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  sub: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  leaf: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
};

function CompetencyNode({
  node,
  depth,
  allCompetencies,
  onRefresh,
}: {
  node: TreeNode;
  depth: number;
  allCompetencies: Competency[];
  onRefresh: () => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [addChildOpen, setAddChildOpen] = useState(false);

  const hasChildren = node.children.length > 0;

  async function handleReorder(direction: "up" | "down") {
    const res = await fetch("/api/competencies/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: node.id, direction }),
    });
    if (res.ok) {
      onRefresh();
    } else {
      const data = await res.json();
      toast.error(data.error);
    }
  }

  async function handleDelete() {
    const res = await fetch(`/api/competencies/${node.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Compétence supprimée");
      onRefresh();
    } else {
      const data = await res.json();
      toast.error(data.error);
    }
    setDeleteOpen(false);
  }

  return (
    <div>
      <div
        className="group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/50"
        style={{ paddingLeft: `${depth * 24 + 8}px` }}
      >
        {/* Expand/collapse toggle */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground"
        >
          {hasChildren ? (
            expanded ? (
              <ChevronDown className="size-4" />
            ) : (
              <ChevronRight className="size-4" />
            )
          ) : (
            <span className="size-4" />
          )}
        </button>

        {/* Title & badge */}
        <span className="font-medium">{node.title}</span>
        <Badge
          variant="secondary"
          className={`text-xs ${levelColors[node.level_in_tree]}`}
        >
          {levelLabels[node.level_in_tree]}
        </Badge>
        {node.tags.length > 0 &&
          node.tags.map((tag) => (
            <Badge key={tag} variant="outline" className="text-xs">
              {tag}
            </Badge>
          ))}

        {/* Description preview */}
        {node.description && (
          <span className="hidden truncate text-sm text-muted-foreground lg:inline">
            — {node.description}
          </span>
        )}

        {/* Actions */}
        <div className="ml-auto flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => handleReorder("up")}
            title="Monter"
          >
            <ArrowUp className="size-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => handleReorder("down")}
            title="Descendre"
          >
            <ArrowDown className="size-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setAddChildOpen(true)}
            title="Ajouter sous-compétence"
          >
            <Plus className="size-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setEditOpen(true)}
            title="Modifier"
          >
            <Pencil className="size-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setDeleteOpen(true)}
            title="Supprimer"
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="size-3" />
          </Button>
        </div>
      </div>

      {/* Children */}
      {expanded &&
        hasChildren &&
        node.children.map((child) => (
          <CompetencyNode
            key={child.id}
            node={child}
            depth={depth + 1}
            allCompetencies={allCompetencies}
            onRefresh={onRefresh}
          />
        ))}

      {/* Edit dialog */}
      <CompetencyFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        competency={node}
        allCompetencies={allCompetencies}
        onSuccess={onRefresh}
      />

      {/* Add child dialog */}
      <CompetencyFormDialog
        open={addChildOpen}
        onOpenChange={setAddChildOpen}
        parentId={node.id}
        allCompetencies={allCompetencies}
        onSuccess={onRefresh}
      />

      {/* Delete confirm */}
      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={node.title}
        hasChildren={hasChildren}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export function CompetencyManager() {
  const [competencies, setCompetencies] = useState<Competency[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [filterCourse, setFilterCourse] = useState<string>("");

  const fetchCompetencies = useCallback(async () => {
    try {
      const res = await fetch("/api/competencies");
      if (res.ok) {
        const data = await res.json();
        setCompetencies(data);
      } else {
        toast.error("Erreur lors du chargement des compétences");
      }
    } catch {
      toast.error("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCompetencies();
  }, [fetchCompetencies]);

  const courses = competencies.filter((c) => c.level_in_tree === "macro");
  const filteredCompetencies = filterCourse
    ? competencies.filter((c) => c.id === filterCourse || c.parent_id === filterCourse)
    : competencies;
  const tree = buildTree(filteredCompetencies);

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Compétences</h1>
          <p className="text-sm text-muted-foreground">
            Gérez l&apos;arborescence des compétences de votre formation
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" />
          Nouvelle compétence
        </Button>
      </div>

      {/* Course filter */}
      {courses.length > 1 && (
        <div className="mt-4 flex items-center gap-3">
          <Filter className="size-4 text-muted-foreground" />
          <select
            value={filterCourse}
            onChange={(e) => setFilterCourse(e.target.value)}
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
        </div>
      )}

      <div className="mt-6 rounded-xl border bg-card">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            Chargement...
          </div>
        ) : tree.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-muted-foreground">
            <FolderTree className="size-12 opacity-40" />
            <p>Aucune compétence créée</p>
            <Button variant="outline" onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" />
              Créer la première compétence
            </Button>
          </div>
        ) : (
          <div className="py-2">
            {tree.map((node) => (
              <CompetencyNode
                key={node.id}
                node={node}
                depth={0}
                allCompetencies={competencies}
                onRefresh={fetchCompetencies}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create root competency dialog */}
      <CompetencyFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        allCompetencies={competencies}
        onSuccess={fetchCompetencies}
      />
    </div>
  );
}
