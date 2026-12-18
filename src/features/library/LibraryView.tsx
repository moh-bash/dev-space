import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  Folder,
  GitBranch,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  bookmarkRepo,
  collectionRepo,
  noteRepo,
  savedPkgRepo,
  savedRepoRepo,
  snippetRepo,
} from '@/src/database/repositories';
import { sanitizeExternalUrl } from '@/src/lib/security';
import { useAppStore } from '@/src/stores/appStore';
import { Button, EmptyState, Input, Modal, Textarea } from '@/src/components/ui/Primitives';
import type {
  BookmarkItem,
  CollectionItem,
  NoteItem,
  SavedPackage,
  SavedRepository,
  SnippetItem,
} from '@/src/types';

type LibraryTab = 'bookmarks' | 'snippets' | 'notes' | 'repos' | 'packages' | 'collections';

export const LibraryView: React.FC = () => {
  const addToast = useAppStore((s) => s.addToast);

  const [tab, setTab] = useState<LibraryTab>('bookmarks');
  const [search, setSearch] = useState('');
  const [selectedCollection, setSelectedCollection] = useState<string>('all');

  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [snippets, setSnippets] = useState<SnippetItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [repos, setRepos] = useState<SavedRepository[]>([]);
  const [packages, setPackages] = useState<SavedPackage[]>([]);
  const [collections, setCollections] = useState<CollectionItem[]>([]);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Form states for modal
  const [formTitle, setFormTitle] = useState('');
  const [formUrlOrLang, setFormUrlOrLang] = useState('');
  const [formBody, setFormBody] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formCollection, setFormCollection] = useState('');

  const loadAll = async () => {
    const [b, s, n, r, p, c] = await Promise.all([
      bookmarkRepo.list(),
      snippetRepo.list(),
      noteRepo.list(),
      savedRepoRepo.list(),
      savedPkgRepo.list(),
      collectionRepo.list(),
    ]);
    setBookmarks(b);
    setSnippets(s);
    setNotes(n);
    setRepos(r);
    setPackages(p);
    setCollections(c);
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const openCreateModal = () => {
    setFormTitle('');
    setFormUrlOrLang(tab === 'snippets' ? 'typescript' : '');
    setFormBody('');
    setFormTags('');
    setFormCollection(selectedCollection !== 'all' ? selectedCollection : '');
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const tags = formTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const colId = formCollection || undefined;

    if (tab === 'bookmarks') {
      await bookmarkRepo.create({
        title: formTitle,
        url: sanitizeExternalUrl(formUrlOrLang),
        description: formBody,
        tags,
        collectionId: colId,
      });
    } else if (tab === 'snippets') {
      await snippetRepo.create({
        title: formTitle,
        language: formUrlOrLang || 'typescript',
        code: formBody,
        tags,
        collectionId: colId,
      });
    } else if (tab === 'notes') {
      await noteRepo.create({
        title: formTitle,
        content: formBody,
        tags,
        collectionId: colId,
      });
    } else if (tab === 'collections') {
      await collectionRepo.create({
        name: formTitle,
        description: formBody,
      });
    }

    setCreateOpen(false);
    await loadAll();
    addToast({ title: 'Saved to Library', variant: 'success' });
  };

  const copyCode = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  const matchesQuery = (text: string, tags: string[] = [], collectionId?: string) => {
    if (selectedCollection !== 'all' && collectionId !== selectedCollection) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return text.toLowerCase().includes(q) || tags.some((t) => t.toLowerCase().includes(q));
  };

  const canCreateInTab = ['bookmarks', 'snippets', 'notes', 'collections'].includes(tab);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">Personal Library</h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Bookmarks, code snippets, notes, saved repositories, packages, and collections stored locally.
          </p>
        </div>
        {canCreateInTab && (
          <Button size="sm" variant="primary" onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5" />
            New {tab.slice(0, -1)}
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1">
        {(
          [
            { id: 'bookmarks', label: `Bookmarks (${bookmarks.length})`, Icon: Bookmark },
            { id: 'snippets', label: `Snippets (${snippets.length})`, Icon: Code2 },
            { id: 'notes', label: `Notes (${notes.length})`, Icon: FileText },
            { id: 'repos', label: `Repositories (${repos.length})`, Icon: GitBranch },
            { id: 'packages', label: `Packages (${packages.length})`, Icon: Package },
            { id: 'collections', label: `Collections (${collections.length})`, Icon: Folder },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 rounded-[calc(var(--radius-control)-2px)] px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              tab === id
                ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Search & Collection Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, tag, or content..."
            className="pl-9"
          />
        </div>
        {['bookmarks', 'snippets', 'notes'].includes(tab) && (
          <select
            value={selectedCollection}
            onChange={(e) => setSelectedCollection(e.target.value)}
            aria-label="Filter by collection"
            className="h-9 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs text-[var(--text-primary)]"
          >
            <option value="all">All Collections</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'bookmarks' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {bookmarks
            .filter((b) => matchesQuery(`${b.title} ${b.description} ${b.url}`, b.tags, b.collectionId))
            .map((bm) => (
              <article
                key={bm.id}
                className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={sanitizeExternalUrl(bm.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                    >
                      <span>{bm.title}</span>
                      <ExternalLink className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    </a>
                    <button
                      type="button"
                      onClick={async () => {
                        await bookmarkRepo.remove(bm.id);
                        await loadAll();
                      }}
                      aria-label={`Delete ${bm.title}`}
                      className="text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {bm.description && (
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{bm.description}</p>
                  )}
                </div>
                <p className="mt-3 truncate text-[11px] text-[var(--text-muted)]">
                  {bm.tags.length > 0 ? bm.tags.join(' · ') : bm.url}
                </p>
              </article>
            ))}
        </div>
      )}

      {tab === 'snippets' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {snippets
            .filter((s) => matchesQuery(`${s.title} ${s.language} ${s.code}`, s.tags, s.collectionId))
            .map((snip) => (
              <article
                key={snip.id}
                className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      {snip.title}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {snip.language}
                      {snip.tags.length > 0 ? ` · ${snip.tags.join(' · ')}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="secondary" onClick={() => void copyCode(snip.id, snip.code)}>
                      {copiedId === snip.id ? (
                        <Check className="h-3.5 w-3.5 text-[var(--status-success)]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      Copy
                    </Button>
                    <button
                      type="button"
                      onClick={async () => {
                        await snippetRepo.remove(snip.id);
                        await loadAll();
                      }}
                      aria-label={`Delete ${snip.title}`}
                      className="p-1.5 text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <pre className="max-h-52 overflow-auto rounded-[var(--radius-control)] bg-[var(--bg-main)] p-3 font-mono text-xs text-[var(--text-primary)]">
                  <code>{snip.code}</code>
                </pre>
              </article>
            ))}
        </div>
      )}

      {tab === 'notes' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {notes
            .filter((n) => matchesQuery(`${n.title} ${n.content}`, n.tags, n.collectionId))
            .map((note) => (
              <article
                key={note.id}
                className="rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {note.title}
                  </h3>
                  <button
                    type="button"
                    onClick={async () => {
                      await noteRepo.remove(note.id);
                      await loadAll();
                    }}
                    aria-label={`Delete ${note.title}`}
                    className="text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-secondary)]">
                  {note.content}
                </p>
              </article>
            ))}
        </div>
      )}

      {tab === 'repos' &&
        (repos.length === 0 ? (
          <EmptyState
            title="No saved repositories"
            description="Save repositories from Developer Hub or GitHub widgets to access them here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {repos
              .filter((r) => matchesQuery(`${r.fullName} ${r.description} ${r.language}`))
              .map((repo) => (
                <article
                  key={repo.id}
                  className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={sanitizeExternalUrl(repo.htmlUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-display text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                      >
                        {repo.fullName}
                      </a>
                      <button
                        type="button"
                        onClick={async () => {
                          await savedRepoRepo.remove(repo.id);
                          await loadAll();
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{repo.description}</p>
                  </div>
                  <p className="mt-3 text-xs text-[var(--text-muted)] tabular-nums">
                    {repo.language} · {repo.stars.toLocaleString()} stars
                  </p>
                </article>
              ))}
          </div>
        ))}

      {tab === 'packages' &&
        (packages.length === 0 ? (
          <EmptyState
            title="No saved packages"
            description="Save npm or PyPI packages from Developer Hub or package widgets."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {packages
              .filter((p) => matchesQuery(`${p.name} ${p.description} ${p.ecosystem}`))
              .map((pkg) => (
                <article
                  key={pkg.id}
                  className="flex flex-col justify-between rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
                        {pkg.name}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await savedPkgRepo.remove(pkg.id);
                          await loadAll();
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{pkg.description}</p>
                  </div>
                  <p className="mt-3 font-mono text-xs text-[var(--text-muted)]">
                    {pkg.ecosystem} · v{pkg.version}
                  </p>
                </article>
              ))}
          </div>
        ))}

      {tab === 'collections' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {collections.map((col) => (
            <div
              key={col.id}
              className="flex items-start justify-between rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--bg-card)] p-4"
            >
              <div>
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">{col.name}</h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{col.description}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await collectionRepo.remove(col.id);
                  await loadAll();
                }}
                className="text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create Item Modal */}
      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={`Create ${tab.slice(0, -1)}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              {tab === 'collections' ? 'Collection Name' : 'Title'}
            </label>
            <Input required value={formTitle} onChange={(e) => setFormTitle(e.target.value)} />
          </div>
          {(tab === 'bookmarks' || tab === 'snippets') && (
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                {tab === 'bookmarks' ? 'URL' : 'Language'}
              </label>
              <Input
                required
                value={formUrlOrLang}
                onChange={(e) => setFormUrlOrLang(e.target.value)}
                placeholder={tab === 'bookmarks' ? 'https://...' : 'typescript'}
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">
              {tab === 'snippets' ? 'Code' : tab === 'notes' ? 'Content' : 'Description'}
            </label>
            <Textarea
              rows={5}
              value={formBody}
              onChange={(e) => setFormBody(e.target.value)}
              className={tab === 'snippets' ? 'font-mono text-xs' : 'text-sm'}
            />
          </div>
          {tab !== 'collections' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                  Tags (comma-separated)
                </label>
                <Input value={formTags} onChange={(e) => setFormTags(e.target.value)} placeholder="react, api" />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">Collection</label>
                <select
                  value={formCollection}
                  onChange={(e) => setFormCollection(e.target.value)}
                  className="h-9 w-full rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="">None</option>
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
