import { notFound } from "next/navigation";
import { FRIEND_IDS, type FriendId } from "@/lib/game-engine/types";
import { MissionShell } from "@/components/game/MissionShell";

export function generateStaticParams() {
  return FRIEND_IDS.map((id) => ({ id }));
}

export default async function MissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!FRIEND_IDS.includes(id as FriendId)) notFound();
  return <MissionShell id={id as FriendId} />;
}
