import { DoodlePattern } from "./Doodles";

/** Faint white doodles across the header, so Bellara reads as "for little kids" on every screen. */
export default function HeaderDoodles() {
  return <DoodlePattern id="header-doodles" opacity={0.16} className="text-on-brand" />;
}
