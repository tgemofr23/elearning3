"use client";

import { useState, useEffect, useRef } from "react";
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
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Upload, Loader2, CheckCircle2 } from "lucide-react";
import type { Competency, AtomType, AtomStatus } from "@/types/database";

const atomTypes: { value: AtomType; label: string; description: string }[] = [
  { value: "question", label: "Question", description: "QCM, réponse ouverte ou décision argumentée" },
  { value: "case_study", label: "Cas pratique", description: "Scénario + questions guidées" },
  { value: "simulation", label: "Simulation", description: "Conversation IA avec rôle défini" },
  { value: "notion", label: "Notion", description: "Explication + exemple + point clé" },
  { value: "recall", label: "Rappel", description: "Version courte pour révision espacée" },
  { value: "real_challenge", label: "Défi réel", description: "Mission terrain à réaliser" },
  { value: "video_capsule", label: "Vidéo", description: "Capsule vidéo YouTube ou Vimeo" },
  { value: "audio_capsule", label: "Audio", description: "Fichier audio à écouter" },
  { value: "image_capsule", label: "Image", description: "Image ou illustration" },
  { value: "example", label: "Exemple", description: "Illustration d'un concept" },
  { value: "counter_example", label: "Contre-exemple", description: "Ce qu'il ne faut pas faire" },
  { value: "conversation", label: "Conversation", description: "Échange guidé avec le coach" },
];

interface AtomFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  atom?: {
    id: string;
    competency_id: string;
    type: AtomType;
    content: Record<string, unknown>;
    difficulty: number;
    duration_seconds: number;
    format: string;
    context_tags: string[];
    cognitive_load: string;
    status: AtomStatus;
  };
  competencies: Competency[];
  onSuccess: () => void;
}

export function AtomFormDialog({
  open,
  onOpenChange,
  atom,
  competencies,
  onSuccess,
}: AtomFormDialogProps) {
  const isEditing = !!atom;

  // Common fields
  const [type, setType] = useState<AtomType>("question");
  const [competencyId, setCompetencyId] = useState("");
  const [difficulty, setDifficulty] = useState("5");
  const [durationSeconds, setDurationSeconds] = useState("120");
  const [format, setFormat] = useState("text");
  const [cognitiveLoad, setCognitiveLoad] = useState("medium");
  const [status, setStatus] = useState<AtomStatus>("draft");
  const [tagsInput, setTagsInput] = useState("");

  // Content fields (stored as flat state, assembled on submit)
  const [contentFields, setContentFields] = useState<Record<string, string>>({});

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (atom) {
        setType(atom.type);
        setCompetencyId(atom.competency_id);
        setDifficulty(String(atom.difficulty));
        setDurationSeconds(String(atom.duration_seconds));
        setFormat(atom.format);
        setCognitiveLoad(atom.cognitive_load);
        setStatus(atom.status);
        setTagsInput(atom.context_tags.join(", "));
        // Flatten content to string fields
        const flat: Record<string, string> = {};
        for (const [key, value] of Object.entries(atom.content)) {
          if (typeof value === "string") {
            flat[key] = value;
          } else if (typeof value === "number") {
            flat[key] = String(value);
          } else if (Array.isArray(value)) {
            flat[key] = JSON.stringify(value, null, 2);
          } else {
            flat[key] = JSON.stringify(value, null, 2);
          }
        }
        setContentFields(flat);
      } else {
        setType("question");
        setCompetencyId(competencies[0]?.id || "");
        setDifficulty("5");
        setDurationSeconds("120");
        setFormat("text");
        setCognitiveLoad("medium");
        setStatus("draft");
        setTagsInput("");
        setContentFields({});
      }
    }
  }, [open, atom, competencies]);

  function updateContent(key: string, value: string) {
    setContentFields((prev) => ({ ...prev, [key]: value }));
  }

  function buildContent(): Record<string, unknown> {
    const content: Record<string, unknown> = {};

    switch (type) {
      case "question": {
        content.type = contentFields.question_type || "mcq";
        content.question = contentFields.question || "";
        if (contentFields.question_type === "mcq" || !contentFields.question_type) {
          try {
            content.options = JSON.parse(contentFields.options || "[]");
          } catch {
            content.options = [];
          }
        }
        if (contentFields.question_type === "open" || contentFields.question_type === "argued_decision") {
          content.rubric = contentFields.rubric || "";
          try {
            content.expected_elements = JSON.parse(contentFields.expected_elements || "[]");
          } catch {
            content.expected_elements = [];
          }
        }
        break;
      }
      case "case_study":
        content.scenario = contentFields.scenario || "";
        content.context = contentFields.context || "";
        try {
          content.questions = JSON.parse(contentFields.questions || "[]");
        } catch {
          content.questions = [];
        }
        break;
      case "simulation":
        content.system_prompt = contentFields.system_prompt || "";
        content.context = contentFields.context || "";
        content.role_description = contentFields.role_description || "";
        try {
          content.evaluation_criteria = JSON.parse(contentFields.evaluation_criteria || "[]");
        } catch {
          content.evaluation_criteria = [];
        }
        content.max_turns = parseInt(contentFields.max_turns || "10");
        break;
      case "notion":
        content.explanation = contentFields.explanation || "";
        content.example = contentFields.example || "";
        content.counter_example = contentFields.counter_example || "";
        content.key_takeaway = contentFields.key_takeaway || "";
        break;
      case "recall":
        content.prompt = contentFields.prompt || "";
        content.expected_answer = contentFields.expected_answer || "";
        try {
          content.hints = JSON.parse(contentFields.hints || "[]");
        } catch {
          content.hints = [];
        }
        break;
      case "real_challenge":
        content.mission = contentFields.mission || "";
        content.instructions = contentFields.instructions || "";
        content.expected_outcome = contentFields.expected_outcome || "";
        try {
          content.reflection_questions = JSON.parse(contentFields.reflection_questions || "[]");
        } catch {
          content.reflection_questions = [];
        }
        break;
      case "video_capsule":
        content.url = contentFields.url || "";
        if (contentFields.title) content.title = contentFields.title;
        if (contentFields.description) content.description = contentFields.description;
        if (contentFields.caption) content.caption = contentFields.caption;
        if (contentFields.start_seconds) content.start_seconds = parseInt(contentFields.start_seconds) || 0;
        break;
      case "audio_capsule":
        content.audio_url = contentFields.audio_url || "";
        if (contentFields.title) content.title = contentFields.title;
        if (contentFields.description) content.description = contentFields.description;
        if (contentFields.transcript) content.transcript = contentFields.transcript;
        break;
      case "image_capsule":
        content.image_url = contentFields.image_url || "";
        if (contentFields.alt_text) content.alt_text = contentFields.alt_text;
        if (contentFields.caption) content.caption = contentFields.caption;
        if (contentFields.description) content.description = contentFields.description;
        break;
      default:
        // For example, counter_example, conversation
        // Store all content fields as-is
        for (const [key, value] of Object.entries(contentFields)) {
          content[key] = value;
        }
    }

    return content;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!competencyId) {
      toast.error("Sélectionnez une compétence");
      return;
    }

    setSaving(true);
    const body = {
      type,
      competency_id: competencyId,
      content: buildContent(),
      difficulty: parseInt(difficulty) || 5,
      duration_seconds: parseInt(durationSeconds) || 120,
      format,
      cognitive_load: cognitiveLoad,
      context_tags: tagsInput.split(",").map((t) => t.trim()).filter(Boolean),
      status,
    };

    try {
      const url = isEditing ? `/api/atoms/${atom.id}` : "/api/atoms";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        toast.success(isEditing ? "Atome modifié" : "Atome créé");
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Modifier l'atome" : "Nouvel atome d'apprentissage"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Modifiez le contenu et les métadonnées de cet atome."
              : "Créez un nouvel atome de contenu pédagogique."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type & Competency */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="atom-type">Type d&apos;atome *</Label>
              <select
                id="atom-type"
                value={type}
                onChange={(e) => {
                  setType(e.target.value as AtomType);
                  setContentFields({});
                }}
                className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {atomTypes.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label} — {t.description}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="atom-comp">Compétence liée *</Label>
              <select
                id="atom-comp"
                value={competencyId}
                onChange={(e) => setCompetencyId(e.target.value)}
                className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="">Sélectionnez...</option>
                {competencies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Separator />

          {/* Dynamic content fields based on type */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Contenu</h3>
            <ContentFieldsForType
              type={type}
              fields={contentFields}
              onChange={updateContent}
            />
          </div>

          <Separator />

          {/* Metadata */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="atom-diff">Difficulté (1-10)</Label>
              <Input
                id="atom-diff"
                type="number"
                min="1"
                max="10"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="atom-dur">Durée (secondes)</Label>
              <Input
                id="atom-dur"
                type="number"
                min="10"
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="atom-format">Format</Label>
              <select
                id="atom-format"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="text">Texte</option>
                <option value="audio">Audio</option>
                <option value="video">Vidéo</option>
                <option value="interactive">Interactif</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="atom-load">Charge cognitive</Label>
              <select
                id="atom-load"
                value={cognitiveLoad}
                onChange={(e) => setCognitiveLoad(e.target.value)}
                className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="low">Faible</option>
                <option value="medium">Moyenne</option>
                <option value="high">Élevée</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="atom-tags">Tags (séparés par virgules)</Label>
              <Input
                id="atom-tags"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Ex: prompt, débutant"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="atom-status">Statut</Label>
              <select
                id="atom-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as AtomStatus)}
                className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="draft">Brouillon</option>
                <option value="published">Publié</option>
              </select>
            </div>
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
              {saving ? "Enregistrement..." : isEditing ? "Enregistrer" : "Créer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Content fields that change based on atom type
function ContentFieldsForType({
  type,
  fields,
  onChange,
}: {
  type: AtomType;
  fields: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  switch (type) {
    case "question":
      return (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Type de question</Label>
            <select
              value={fields.question_type || "mcq"}
              onChange={(e) => onChange("question_type", e.target.value)}
              className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="mcq">QCM</option>
              <option value="open">Réponse ouverte</option>
              <option value="argued_decision">Décision argumentée</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Question *</Label>
            <Textarea
              value={fields.question || ""}
              onChange={(e) => onChange("question", e.target.value)}
              placeholder="Posez votre question..."
              rows={3}
            />
          </div>
          {(fields.question_type === "mcq" || !fields.question_type) && (
            <div className="space-y-1.5">
              <Label>Options (JSON)</Label>
              <Textarea
                value={
                  fields.options ||
                  JSON.stringify(
                    [
                      { text: "Option A", correct: true, feedback: "Bonne réponse !" },
                      { text: "Option B", correct: false, feedback: "Ce n'est pas ça." },
                    ],
                    null,
                    2
                  )
                }
                onChange={(e) => onChange("options", e.target.value)}
                rows={8}
                className="font-mono text-xs"
              />
              <p className="text-xs text-muted-foreground">
                Format : [{`{ "text": "...", "correct": true/false, "feedback": "..." }`}]
              </p>
            </div>
          )}
          {(fields.question_type === "open" || fields.question_type === "argued_decision") && (
            <>
              <div className="space-y-1.5">
                <Label>Grille d&apos;évaluation (rubric)</Label>
                <Textarea
                  value={fields.rubric || ""}
                  onChange={(e) => onChange("rubric", e.target.value)}
                  placeholder="Critères d'évaluation pour la correction IA..."
                  rows={3}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Éléments attendus (JSON array)</Label>
                <Textarea
                  value={fields.expected_elements || '["élément 1", "élément 2"]'}
                  onChange={(e) => onChange("expected_elements", e.target.value)}
                  rows={3}
                  className="font-mono text-xs"
                />
              </div>
            </>
          )}
        </div>
      );

    case "case_study":
      return (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Scénario *</Label>
            <Textarea
              value={fields.scenario || ""}
              onChange={(e) => onChange("scenario", e.target.value)}
              placeholder="Décrivez le scénario du cas pratique..."
              rows={4}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Contexte</Label>
            <Textarea
              value={fields.context || ""}
              onChange={(e) => onChange("context", e.target.value)}
              placeholder="Contexte supplémentaire..."
              rows={2}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Questions (JSON)</Label>
            <Textarea
              value={
                fields.questions ||
                JSON.stringify(
                  [{ question: "Question 1 ?", rubric: "Critères..." }],
                  null,
                  2
                )
              }
              onChange={(e) => onChange("questions", e.target.value)}
              rows={6}
              className="font-mono text-xs"
            />
          </div>
        </div>
      );

    case "simulation":
      return (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>System prompt *</Label>
            <Textarea
              value={fields.system_prompt || ""}
              onChange={(e) => onChange("system_prompt", e.target.value)}
              placeholder="Instructions pour l'IA qui jouera le rôle..."
              rows={4}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Description du rôle</Label>
            <Textarea
              value={fields.role_description || ""}
              onChange={(e) => onChange("role_description", e.target.value)}
              placeholder="Ex: Vous êtes un client mécontent..."
              rows={2}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Contexte</Label>
            <Textarea
              value={fields.context || ""}
              onChange={(e) => onChange("context", e.target.value)}
              placeholder="Contexte de la simulation..."
              rows={2}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Critères d&apos;évaluation (JSON array)</Label>
              <Textarea
                value={fields.evaluation_criteria || '["critère 1", "critère 2"]'}
                onChange={(e) => onChange("evaluation_criteria", e.target.value)}
                rows={3}
                className="font-mono text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Nombre max de tours</Label>
              <Input
                type="number"
                min="1"
                max="50"
                value={fields.max_turns || "10"}
                onChange={(e) => onChange("max_turns", e.target.value)}
              />
            </div>
          </div>
        </div>
      );

    case "notion":
      return (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Explication *</Label>
            <Textarea
              value={fields.explanation || ""}
              onChange={(e) => onChange("explanation", e.target.value)}
              placeholder="Expliquez le concept..."
              rows={4}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Exemple</Label>
            <Textarea
              value={fields.example || ""}
              onChange={(e) => onChange("example", e.target.value)}
              placeholder="Un exemple concret..."
              rows={3}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Contre-exemple (optionnel)</Label>
            <Textarea
              value={fields.counter_example || ""}
              onChange={(e) => onChange("counter_example", e.target.value)}
              placeholder="Ce qu'il ne faut pas faire..."
              rows={2}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Point clé à retenir</Label>
            <Textarea
              value={fields.key_takeaway || ""}
              onChange={(e) => onChange("key_takeaway", e.target.value)}
              placeholder="La phrase clé que l'apprenant doit retenir..."
              rows={2}
            />
          </div>
        </div>
      );

    case "recall":
      return (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Question de rappel *</Label>
            <Textarea
              value={fields.prompt || ""}
              onChange={(e) => onChange("prompt", e.target.value)}
              placeholder="Qu'est-ce que... ?"
              rows={2}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Réponse attendue</Label>
            <Textarea
              value={fields.expected_answer || ""}
              onChange={(e) => onChange("expected_answer", e.target.value)}
              placeholder="La réponse correcte..."
              rows={3}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Indices (JSON array)</Label>
            <Textarea
              value={fields.hints || '["indice 1", "indice 2"]'}
              onChange={(e) => onChange("hints", e.target.value)}
              rows={3}
              className="font-mono text-xs"
            />
          </div>
        </div>
      );

    case "real_challenge":
      return (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Mission *</Label>
            <Textarea
              value={fields.mission || ""}
              onChange={(e) => onChange("mission", e.target.value)}
              placeholder="Décrivez la mission terrain..."
              rows={3}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Instructions</Label>
            <Textarea
              value={fields.instructions || ""}
              onChange={(e) => onChange("instructions", e.target.value)}
              placeholder="Étapes à suivre..."
              rows={3}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Résultat attendu</Label>
            <Textarea
              value={fields.expected_outcome || ""}
              onChange={(e) => onChange("expected_outcome", e.target.value)}
              placeholder="Ce que l'apprenant devrait produire..."
              rows={2}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Questions de réflexion (JSON array)</Label>
            <Textarea
              value={fields.reflection_questions || '["question 1 ?"]'}
              onChange={(e) => onChange("reflection_questions", e.target.value)}
              rows={3}
              className="font-mono text-xs"
            />
          </div>
        </div>
      );

    case "video_capsule":
      return <VideoCapsuleFields fields={fields} onChange={onChange} />;

    case "audio_capsule":
      return <AudioCapsuleFields fields={fields} onChange={onChange} />;

    case "image_capsule":
      return <ImageCapsuleFields fields={fields} onChange={onChange} />;

    default:
      // Generic fields for example, counter_example, conversation
      return (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Contenu (texte principal)</Label>
            <Textarea
              value={fields.content || ""}
              onChange={(e) => onChange("content", e.target.value)}
              placeholder="Contenu de l'atome..."
              rows={6}
            />
          </div>
        </div>
      );
  }
}

// --- Helper: extract YouTube/Vimeo embed URL from a raw URL ---
function getEmbedUrl(url: string): string | null {
  if (!url) return null;
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&modestbranding=1`;
  const vimeoMatch = url.match(/(?:vimeo\.com\/(?:video\/)?|player\.vimeo\.com\/video\/)(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}?byline=0&portrait=0`;
  return null;
}

// --- VIDEO CAPSULE form ---
function VideoCapsuleFields({
  fields,
  onChange,
}: {
  fields: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  const embedUrl = getEmbedUrl(fields.url || "");

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label>URL YouTube ou Vimeo *</Label>
        <Input
          value={fields.url || ""}
          onChange={(e) => onChange("url", e.target.value)}
          placeholder="https://www.youtube.com/watch?v=... ou https://vimeo.com/..."
        />
        {fields.url && !embedUrl && (
          <p className="text-xs text-destructive">URL non reconnue. Seuls YouTube et Vimeo sont supportés.</p>
        )}
      </div>

      {/* Live preview */}
      {embedUrl && (
        <div className="rounded-xl overflow-hidden border bg-black" style={{ paddingBottom: '56.25%', position: 'relative' }}>
          <iframe
            src={embedUrl}
            className="absolute inset-0 w-full h-full"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title="Preview vidéo"
          />
        </div>
      )}

      <div className="space-y-1.5">
        <Label>Titre (optionnel)</Label>
        <Input
          value={fields.title || ""}
          onChange={(e) => onChange("title", e.target.value)}
          placeholder="Titre de la vidéo..."
        />
      </div>
      <div className="space-y-1.5">
        <Label>Description (optionnel)</Label>
        <Textarea
          value={fields.description || ""}
          onChange={(e) => onChange("description", e.target.value)}
          placeholder="Contexte ou consigne avant de regarder..."
          rows={2}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Légende (optionnel)</Label>
        <Input
          value={fields.caption || ""}
          onChange={(e) => onChange("caption", e.target.value)}
          placeholder="Texte affiché sous la vidéo..."
        />
      </div>
      <div className="space-y-1.5">
        <Label>Démarrer à (secondes, optionnel)</Label>
        <Input
          type="number"
          min="0"
          value={fields.start_seconds || ""}
          onChange={(e) => onChange("start_seconds", e.target.value)}
          placeholder="0"
        />
      </div>
    </div>
  );
}

// --- AUDIO CAPSULE form ---
function AudioCapsuleFields({
  fields,
  onChange,
}: {
  fields: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label>Fichier audio *</Label>
        <FileUploadField
          accept="audio/*"
          folder="audio"
          currentUrl={fields.audio_url}
          onUploaded={(url) => onChange("audio_url", url)}
          fileType="audio"
        />
      </div>
      {fields.audio_url && (
        <audio controls src={fields.audio_url} className="w-full rounded-lg" />
      )}
      <div className="space-y-1.5">
        <Label>Titre (optionnel)</Label>
        <Input
          value={fields.title || ""}
          onChange={(e) => onChange("title", e.target.value)}
          placeholder="Titre de l'audio..."
        />
      </div>
      <div className="space-y-1.5">
        <Label>Description (optionnel)</Label>
        <Textarea
          value={fields.description || ""}
          onChange={(e) => onChange("description", e.target.value)}
          placeholder="Contexte ou consigne avant d'écouter..."
          rows={2}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Transcription (optionnel)</Label>
        <Textarea
          value={fields.transcript || ""}
          onChange={(e) => onChange("transcript", e.target.value)}
          placeholder="Transcription textuelle de l'audio..."
          rows={4}
        />
      </div>
    </div>
  );
}

// --- IMAGE CAPSULE form ---
function ImageCapsuleFields({
  fields,
  onChange,
}: {
  fields: Record<string, string>;
  onChange: (key: string, value: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label>Image *</Label>
        <FileUploadField
          accept="image/*"
          folder="images"
          currentUrl={fields.image_url}
          onUploaded={(url) => onChange("image_url", url)}
          fileType="image"
        />
      </div>
      {fields.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={fields.image_url} alt="Preview" className="rounded-xl max-h-48 object-contain border bg-muted/30 w-full" />
      )}
      <div className="space-y-1.5">
        <Label>Texte alternatif (optionnel)</Label>
        <Input
          value={fields.alt_text || ""}
          onChange={(e) => onChange("alt_text", e.target.value)}
          placeholder="Description pour l'accessibilité..."
        />
      </div>
      <div className="space-y-1.5">
        <Label>Légende (optionnel)</Label>
        <Input
          value={fields.caption || ""}
          onChange={(e) => onChange("caption", e.target.value)}
          placeholder="Texte affiché sous l'image..."
        />
      </div>
      <div className="space-y-1.5">
        <Label>Description (optionnel)</Label>
        <Textarea
          value={fields.description || ""}
          onChange={(e) => onChange("description", e.target.value)}
          placeholder="Contexte ou explication de l'image..."
          rows={2}
        />
      </div>
    </div>
  );
}

// --- Reusable file upload field ---
function FileUploadField({
  accept,
  folder,
  currentUrl,
  onUploaded,
  fileType,
}: {
  accept: string;
  folder: string;
  currentUrl?: string;
  onUploaded: (url: string) => void;
  fileType: "audio" | "image";
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);

      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        onUploaded(data.url);
        toast.success("Fichier uploadé avec succès");
      } else {
        const data = await res.json();
        toast.error(data.error || "Erreur lors de l'upload");
      }
    } catch {
      toast.error("Erreur réseau lors de l'upload");
    } finally {
      setUploading(false);
      // Reset input so the same file can be re-uploaded if needed
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={fileRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
        id={`upload-${folder}`}
      />
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-2"
        >
          {uploading ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> Upload en cours...</>
          ) : (
            <><Upload className="h-4 w-4" /> Choisir un fichier {fileType === "audio" ? "audio" : "image"}</>
          )}
        </Button>
        {currentUrl && !uploading && (
          <span className="flex items-center gap-1 text-xs text-green-600">
            <CheckCircle2 className="h-3.5 w-3.5" /> Fichier uploadé
          </span>
        )}
      </div>
      {currentUrl && (
        <p className="text-xs text-muted-foreground truncate max-w-sm" title={currentUrl}>
          {currentUrl.split("/").pop()}
        </p>
      )}
    </div>
  );
}
