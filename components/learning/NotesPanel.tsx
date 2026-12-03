'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Check, Pencil, StickyNote, Trash2, X } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { EmptyState, Skeleton } from '@/components/ui/misc';
import { cn } from '@/lib/utils';

interface Note {
  id: string;
  content: string;
  highlight?: string | null;
  color: string;
  createdAt: string;
}

/** Note colours map to semantic tokens so they stay on-palette. */
const COLORS: Record<string, { swatch: string; card: string; label: string }> = {
  yellow: { swatch: 'bg-warning', card: 'border-l-warning bg-warning-soft', label: 'Key idea' },
  blue: { swatch: 'bg-info', card: 'border-l-info bg-info-soft', label: 'Definition' },
  green: { swatch: 'bg-success', card: 'border-l-success bg-success-soft', label: 'Got it' },
  pink: { swatch: 'bg-brand', card: 'border-l-brand bg-brand-soft', label: 'Exam trap' },
  purple: { swatch: 'bg-ink-secondary', card: 'border-l-ink-secondary bg-surface-muted', label: 'Question' },
};

export default function NotesPanel({
  lessonId,
  lessonTitle,
  isOpen,
  onClose,
}: {
  lessonId: string;
  lessonTitle: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [color, setColor] = useState('yellow');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    fetch(`/api/learning/notes?lessonId=${lessonId}`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setNotes)
      .catch(() => setNotes([]))
      .finally(() => setLoading(false));
  }, [isOpen, lessonId]);

  const create = async () => {
    if (!draft.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/learning/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId, content: draft.trim(), color }),
      });
      if (res.ok) {
        const note = await res.json();
        setNotes((prev) => [note, ...prev]);
        setDraft('');
      }
    } finally {
      setSaving(false);
    }
  };

  const update = async (id: string) => {
    if (!editText.trim()) return;
    const res = await fetch(`/api/learning/notes?id=${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: editText.trim() }),
    });
    if (res.ok) {
      const updated = await res.json();
      setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...updated } : n)));
      setEditingId(null);
    }
  };

  const remove = async (id: string) => {
    const res = await fetch(`/api/learning/notes?id=${id}`, { method: 'DELETE' });
    if (res.ok) setNotes((prev) => prev.filter((n) => n.id !== id));
    setConfirmDelete(null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent title="Lesson notes" description={lessonTitle} size="lg">
        <div className="border-b border-line bg-surface-muted/50 px-6 py-5">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) create();
            }}
            placeholder="Write what you want to remember. Explain it in your own words."
            rows={3}
            aria-label="New note"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Note type">
              {Object.entries(COLORS).map(([key, c]) => (
                <button
                  key={key}
                  role="radio"
                  aria-checked={color === key}
                  onClick={() => setColor(key)}
                  className={cn(
                    'flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors',
                    color === key ? 'border-ink bg-surface text-ink' : 'border-line text-ink-muted hover:text-ink'
                  )}
                >
                  <span className={cn('h-2 w-2 rounded-full', c.swatch)} />
                  {c.label}
                </button>
              ))}
            </div>
            <Button size="sm" onClick={create} disabled={!draft.trim()} loading={saving}>
              Save note
            </Button>
          </div>
        </div>

        <div className="px-6 py-5">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : notes.length === 0 ? (
            <EmptyState
              icon={<StickyNote />}
              title="No notes for this lesson yet"
              description="Writing a concept down in your own words is one of the fastest ways to make it stick."
              className="py-8"
            />
          ) : (
            <ul className="space-y-3">
              {notes.map((note) => {
                const c = COLORS[note.color] ?? COLORS.yellow;
                const editing = editingId === note.id;
                return (
                  <li key={note.id} className={cn('rounded-lg border-l-[3px] px-4 py-3', c.card)}>
                    {editing ? (
                      <div className="space-y-2">
                        <Textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={3} aria-label="Edit note" />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => update(note.id)}>
                            <Check /> Save
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                            <X /> Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="whitespace-pre-wrap text-sm leading-6 text-ink">{note.content}</p>
                        {note.highlight && <p className="mt-2 border-l-2 border-line-strong pl-2 text-xs italic text-ink-secondary">{note.highlight}</p>}
                        <div className="mt-2 flex items-center justify-between text-2xs text-ink-muted">
                          <span>
                            {c.label} · {format(new Date(note.createdAt), 'MMM d, yyyy')}
                          </span>
                          {confirmDelete === note.id ? (
                            <span className="flex items-center gap-2">
                              Delete this note?
                              <Button size="sm" variant="danger" className="h-6 px-2" onClick={() => remove(note.id)}>
                                Delete
                              </Button>
                              <Button size="sm" variant="ghost" className="h-6 px-2" onClick={() => setConfirmDelete(null)}>
                                Keep
                              </Button>
                            </span>
                          ) : (
                            <span className="flex gap-1">
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                className="h-7 w-7"
                                aria-label="Edit note"
                                onClick={() => {
                                  setEditingId(note.id);
                                  setEditText(note.content);
                                }}
                              >
                                <Pencil />
                              </Button>
                              <Button size="icon-sm" variant="ghost" className="h-7 w-7 hover:text-danger" aria-label="Delete note" onClick={() => setConfirmDelete(note.id)}>
                                <Trash2 />
                              </Button>
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
