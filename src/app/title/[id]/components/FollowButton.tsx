"use client";

import { LuBell, LuBellOff } from "react-icons/lu";
import type { TitleCard } from "@/types/catalog";
import { Button } from "@/components/common/Button";
import { useFollows } from "@/hooks/useFollows";

export default function FollowButton({ title }: { title: TitleCard }) {
  const { isFollowing, toggle } = useFollows();
  const on = isFollowing(title.id);
  return (
    <Button
      variant="glass"
      onClick={() => toggle(title)}
      icon={on ? <LuBellOff className="size-5" /> : <LuBell className="size-5" />}
      className="h-12"
      title={on ? "Stop new-episode alerts" : "Get told when new episodes land"}
    >
      {on ? "Following" : "Follow"}
    </Button>
  );
}
