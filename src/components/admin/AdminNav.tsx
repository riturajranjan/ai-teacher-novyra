"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@prisma/client";
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  Layers,
  FileText,
  BookMarked,
  HelpCircle,
  Image as ImageIcon,
  Search,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/boards", label: "Boards", icon: BookOpen },
  { href: "/admin/classes", label: "Classes", icon: GraduationCap },
  { href: "/admin/subjects", label: "Subjects", icon: Layers },
  { href: "/admin/chapters", label: "Chapters", icon: FileText },
  { href: "/admin/lessons", label: "Lessons", icon: BookMarked },
  { href: "/admin/quizzes", label: "Quizzes", icon: HelpCircle },
  { href: "/admin/media", label: "Media", icon: ImageIcon },
  { href: "/admin/search", label: "Search", icon: Search },
];

export default function AdminNav({ role }: { role: Role }) {
  const pathname = usePathname();

  const items =
    role === "SUPER_ADMIN" ? [...NAV_ITEMS, { href: "/admin/users", label: "Users", icon: Users }] : NAV_ITEMS;

  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
