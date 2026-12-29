import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ExternalLink,
  GitFork,
  Link as LinkIcon,
  MapPin,
  Search,
  Star,
  User,
  Users,
} from 'lucide-react';
import {
  computeLanguageBreakdown,
  fetchGitHubUserProfile,
  fetchGitHubUserRepos,
  isValidGitHubUsername,
  sanitizeGitHubUsername,
  type GitHubRepo,
  type GitHubUserProfile,
} from '@/src/integrations/github';
import { sanitizeExternalUrl } from '@/src/lib/security';
import { useAppStore } from '@/src/stores/appStore';
import { Button, ErrorState, Input, SkeletonRows } from '@/src/components/ui/Primitives';
import type { WidgetProps } from '@/src/types';

interface GitHubProfileSettings extends Record<string, unknown> {
  username?: string;
}

export const GitHubProfileWidget: React.FC<WidgetProps<GitHubProfileSettings>> = ({
  settings,
  onUpdateSettings,
  refreshSignal,
}) => {
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const isAr = (preferences.language ?? 'en') === 'ar';

  const savedUsername = (settings.username ?? preferences.githubUsername ?? '').trim();
  const [inputValue, setInputValue] = useState(savedUsername);
  const [activeUsername, setActiveUsername] = useState(savedUsername);
  const [profile, setProfile] = useState<GitHubUserProfile | null>(null);
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(!savedUsername);

  useEffect(() => {
    if (savedUsername && savedUsername !== activeUsername) {
      setActiveUsername(savedUsername);
      setInputValue(savedUsername);
      setEditing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedUsername]);

  const loadProfile = async (username: string, force = false) => {
    const clean = sanitizeGitHubUsername(username);
    if (!clean) {
      setProfile(null);
      setRepos([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [userRes, reposRes] = await Promise.all([
        fetchGitHubUserProfile(clean, force),
        fetchGitHubUserRepos(clean, 12, force),
      ]);
      setProfile(userRes.data);
      setRepos(reposRes.data);
      setEditing(false);
    } catch (err) {
      setProfile(null);
      setRepos([]);
      setError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر جلب الملف الشخصي من GitHub'
            : 'Unable to load GitHub profile',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!activeUsername) return;
    void loadProfile(activeUsername, refreshSignal > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUsername, refreshSignal]);

  const totalStars = useMemo(
    () => repos.reduce((sum, r) => sum + r.stargazers_count, 0),
    [repos],
  );
  const languages = useMemo(() => computeLanguageBreakdown(repos), [repos]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeGitHubUsername(inputValue);
    if (!isValidGitHubUsername(clean)) {
      setError(
        isAr
          ? 'يرجى إدخال اسم مستخدم GitHub صحيح.'
          : 'Please enter a valid GitHub username.',
      );
      return;
    }
    setError(null);
    setActiveUsername(clean);
    onUpdateSettings({ username: clean });
    void updatePreferences({ githubUsername: clean });
  };

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Username Form */}
      {(editing || !profile) && (
        <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <User className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <Input
              dir="ltr"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={isAr ? 'اسم المستخدم مثل: torvalds' : 'GitHub username (e.g. torvalds)'}
              className="h-8 ps-8 text-xs"
            />
          </div>
          <Button type="submit" size="sm" variant="primary" disabled={loading}>
            <Search className="h-3.5 w-3.5" />
            {isAr ? 'عرض' : 'Load'}
          </Button>
        </form>
      )}

      {!activeUsername && !loading ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-secondary)]/35 p-4 text-center">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
            <User className="h-5 w-5" />
          </div>
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            {isAr ? 'اعرض ملفك الشخصي على GitHub' : 'Preview Your GitHub Profile'}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            {isAr
              ? 'فقط أدخل اسم المستخدم وسنعرض لك إحصائياتك، لغاتك، وأحدث مستودعاتك بتصميم مريح.'
              : 'Enter any GitHub username to explore stats, top languages, and recent repos.'}
          </p>
        </div>
      ) : loading && !profile ? (
        <SkeletonRows rows={4} />
      ) : error && !profile ? (
        <ErrorState message={error} onRetry={() => void loadProfile(activeUsername, true)} />
      ) : profile ? (
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto ds-fade-in">
          {/* Hero Profile Card */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/65 p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={profile.avatar_url}
                  alt={profile.login}
                  className="h-12 w-12 shrink-0 rounded-full border-2 border-[var(--accent-primary)]/45 object-cover shadow-sm"
                />
                <div className="min-w-0">
                  <a
                    href={sanitizeExternalUrl(profile.html_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-display text-sm font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                  >
                    <span className="truncate">{profile.name || profile.login}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                  </a>
                  <p dir="ltr" className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                    @{profile.login}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="shrink-0 rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-[10px] text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {isAr ? 'تغيير' : 'Change'}
              </button>
            </div>

            {profile.bio && (
              <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {profile.bio}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
              {profile.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {profile.location}
                </span>
              )}
              {profile.company && (
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {profile.company}
                </span>
              )}
              {profile.blog && (
                <a
                  href={sanitizeExternalUrl(
                    profile.blog.startsWith('http') ? profile.blog : `https://${profile.blog}`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[var(--accent-primary)]"
                >
                  <LinkIcon className="h-3 w-3" />
                  <span className="max-w-[140px] truncate">{profile.blog}</span>
                </a>
              )}
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-4 gap-1.5 pt-1 text-center tabular-nums">
              {[
                { label: isAr ? 'المستودعات' : 'Repos', value: profile.public_repos },
                { label: isAr ? 'متابعون' : 'Followers', value: profile.followers },
                { label: isAr ? 'يتابع' : 'Following', value: profile.following },
                { label: isAr ? 'النجوم' : 'Stars', value: totalStars },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]/65 py-1.5 px-1"
                >
                  <p className="font-mono text-xs font-bold text-[var(--text-primary)]">
                    {stat.value.toLocaleString()}
                  </p>
                  <p className="text-[9px] text-[var(--text-muted)]">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Language Breakdown Bar */}
          {languages.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                {languages.map((lang) => (
                  <div
                    key={lang.language}
                    title={`${lang.language}: ${lang.percent}%`}
                    style={{ width: `${Math.max(lang.percent, 4)}%`, backgroundColor: lang.color }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[var(--text-secondary)]">
                {languages.map((lang) => (
                  <span key={lang.language} className="inline-flex items-center gap-1">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: lang.color }}
                    />
                    {lang.language} {lang.percent}%
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Recent Repositories */}
          {repos.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <Users className="h-3 w-3" />
                <span>{isAr ? 'أحدث المستودعات' : 'Recent Repositories'}</span>
              </div>
              <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/40 px-2.5">
                {repos.slice(0, 5).map((repo) => (
                  <a
                    key={repo.id}
                    href={sanitizeExternalUrl(repo.html_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 py-2 hover:text-[var(--accent-primary)] transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {repo.name}
                      </p>
                      {repo.description && (
                        <p className="truncate text-[10px] text-[var(--text-muted)]">
                          {repo.description}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2 font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                      <span className="inline-flex items-center gap-0.5">
                        <Star className="h-2.5 w-2.5 text-[var(--status-warning)]" />
                        {repo.stargazers_count}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <GitFork className="h-2.5 w-2.5" />
                        {repo.forks_count}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
