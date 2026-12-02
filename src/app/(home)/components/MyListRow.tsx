"use client";

import ContentRow from "@/components/shared/ContentRow";
import { useMyList } from "@/hooks/useMyList";

export default function MyListRow() {
  const { list } = useMyList();
  if (!list.length) return null;
  return <ContentRow title="My List" href="/my-list" items={list.slice(0, 20)} />;
}
