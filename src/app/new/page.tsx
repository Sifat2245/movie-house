import type { Metadata } from "next";
import NewView from "./components/NewView";

export const metadata: Metadata = { title: "New & Hot" };

export default function NewPage() {
  return <NewView />;
}
