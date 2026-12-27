"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/api/auth-store";
import { notificationsApi } from "@/lib/api/endpoints/auth";
import type { UserProfile } from "@/lib/api/types";
import { roles, type Role } from "@/lib/roles";

export function formatShellUser(role: Role, user: UserProfile | null) {
  if (!user) {
    return {
      name: roles[role].user.name,
      caption: roles[role].user.caption,
      initials: roles[role].user.initials,
      scope: roles[role].scope,
    };
  }

  const trimmedName = user.name.trim();
  const initials =
    role === "student"
      ? trimmedName.slice(-2) || trimmedName.slice(0, 1)
      : trimmedName.slice(0, 1);

  if (role === "student") {
    const classLabel =
      user.grade && user.class_no ? `${user.grade}학년 ${user.class_no}반` : "";
    const numberCode =
      user.grade && user.class_no && user.number
        ? `${user.grade}${user.class_no}${String(user.number).padStart(2, "0")}`
        : user.id;
    return {
      name: trimmedName,
      caption: numberCode,
      initials,
      scope: classLabel ? `학생 · ${classLabel}` : "학생",
    };
  }

  if (role === "teacher") {
    const position = user.position ?? "교사";
    const classLabel =
      user.grade && user.class_no ? `${user.grade}학년 ${user.class_no}반` : "";
    return {
      name: trimmedName.endsWith("선생님") ? trimmedName : `${trimmedName} 선생님`,
      caption: user.id,
      initials,
      scope: classLabel ? `${position} · ${classLabel}` : position,
    };
  }

  return {
    name: trimmedName || "관리자",
    caption: user.id,
    initials: initials || "관",
    scope: "관리자",
  };
}

export function useUnreadNotificationCount(): number {
  const { isAuthenticated, user } = useAuth();
  const [count, setCount] = useState(0);
  const canFetch = isAuthenticated && !user?.must_change_password;

  useEffect(() => {
    if (!canFetch) return;

    let cancelled = false;
    const load = async () => {
      try {
        const res = await notificationsApi.unreadCount();
        if (!cancelled) {
          setCount(Math.max(0, Number(res?.unread_count ?? 0)));
        }
      } catch {
        // 알림 개수 조회 실패 시 UI를 막지 않는다.
      }
    };

    void load();
    const timer = window.setInterval(() => void load(), 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [canFetch]);

  return canFetch ? count : 0;
}
