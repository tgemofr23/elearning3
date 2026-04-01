"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Brain, MessageCircle, Map, User } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Accueil", icon: Home, highlight: false },
  { href: "/competencies", label: "Compétences", icon: Map, highlight: false },
  { href: "/coach", label: "Coach", icon: MessageCircle, highlight: true },
  { href: "/profile", label: "Profil", icon: User, highlight: false },
] as const;

export function LearnerNav() {
  const pathname = usePathname();

  return (
    <nav className="sticky bottom-0 z-50 border-t bg-card/95 backdrop-blur-lg supports-[backdrop-filter]:bg-card/80 safe-bottom">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href || pathname?.startsWith(item.href + "/");
          const Icon = item.icon;

          // Le bouton Coach est mis en avant (style inspiré des moodboards)
          if (item.highlight) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center gap-0.5 -mt-4"
              >
                <div
                  className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-all",
                    isActive
                      ? "bg-brand-orange text-white scale-110"
                      : "bg-brand-orange/90 text-white"
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className={cn(
                  "text-[10px] font-medium",
                  isActive ? "text-brand-orange" : "text-muted-foreground"
                )}>{item.label}</span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-1.5 text-[10px] font-medium transition-colors",
                isActive
                  ? "text-brand-orange"
                  : "text-muted-foreground"
              )}
            >
              <div className={cn(
                "p-1.5 rounded-xl transition-colors",
                isActive && "bg-brand-orange-soft"
              )}>
                <Icon className="h-5 w-5" />
              </div>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
