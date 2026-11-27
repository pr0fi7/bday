import Link from "next/link";
import { FRIEND_IDS } from "@/lib/game-engine/types";
export default function Play() {
  return <div className="p-8 space-y-2">{FRIEND_IDS.map((id) => <div key={id}><Link className="underline" href={`/mission/${id}`}>{id}</Link></div>)}</div>;
}
