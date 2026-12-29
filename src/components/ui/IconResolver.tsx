import React from 'react';
import {
  Bookmark,
  BookOpen,
  CheckSquare,
  Clock,
  CloudSun,
  Code2,
  Compass,
  ExternalLink,
  FileCode2,
  FileText,
  Flame,
  GitBranch,
  Globe,
  Headphones,
  Layers,
  Map,
  MoonStar,
  Newspaper,
  Package,
  Search,
  Sparkles,
  Tag,
  Target,
  Timer,
  User,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Bookmark,
  BookOpen,
  CheckSquare,
  Clock,
  CloudSun,
  Code2,
  Compass,
  ExternalLink,
  FileCode2,
  FileText,
  Flame,
  GitBranch,
  Globe,
  Headphones,
  Layers,
  Map,
  MoonStar,
  Newspaper,
  Package,
  Search,
  Sparkles,
  Tag,
  Target,
  Timer,
  User,
};

export const IconResolver: React.FC<{ name: string; className?: string }> = ({
  name,
  className = 'h-4 w-4',
}) => {
  const Component = ICON_MAP[name] ?? Layers;
  return <Component className={className} />;
};
