import EmptyState from "@/components/common/EmptyState";
import { LinkButton } from "@/components/common/Button";

export default function NotFound() {
  return (
    <div className="px-4 pt-32">
      <EmptyState
        title="Lost in the reels"
        body="That page isn't on the server. Let's get you back to the good stuff."
        action={<LinkButton href="/">Back to home</LinkButton>}
      />
    </div>
  );
}
