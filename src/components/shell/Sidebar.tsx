"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { HomeIcon, PlusCircleIcon } from "@/components/ui/Icons";
import { useSession, type MenuNode } from "@/lib/auth";

function isActive(node: MenuNode, pathname: string): boolean {
  if (!node.route) return false;
  if (node.route === "/") return pathname === "/";
  return pathname === node.route || pathname.startsWith(`${node.route}/`);
}

/** Keys of the groups that contain the current page (longest matching route wins). */
function activeTrail(nodes: MenuNode[], pathname: string): { keys: string[]; leaf: string | null } {
  let best: { keys: string[]; leaf: string; length: number } | null = null;
  const walk = (list: MenuNode[], trail: string[]) => {
    for (const node of list) {
      if (isActive(node, pathname) && node.route && (!best || node.route.length > best.length)) {
        best = { keys: trail, leaf: node.key, length: node.route.length };
      }
      if (node.children?.length) walk(node.children, [...trail, node.key]);
    }
  };
  walk(nodes, []);
  const found = best as { keys: string[]; leaf: string } | null;
  return found ? { keys: found.keys, leaf: found.leaf } : { keys: [], leaf: null };
}

interface ItemProps {
  node: MenuNode;
  open: Set<string>;
  toggle: (key: string) => void;
  leaf: string | null;
}

function Item({ node, open, toggle, leaf }: ItemProps) {
  const hasChildren = !!node.children?.length;
  if (!hasChildren) {
    if (!node.route) return null;
    return (
      <li>
        <Link className={node.key === leaf ? "menu-item active" : "menu-item"} href={node.route}>
          {node.route === "/" && <HomeIcon />}
          {node.name}
        </Link>
      </li>
    );
  }
  const expanded = open.has(node.key);
  return (
    <li>
      <button type="button" className="menu-item" aria-expanded={expanded} onClick={() => toggle(node.key)}>
        <PlusCircleIcon open={expanded} />
        {node.name}
      </button>
      {expanded && (
        <ul>
          {node.children!.map((child) => (
            <Item key={child.key} node={child} open={open} toggle={toggle} leaf={leaf} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Left accordion menu, built from `GET /auth/menu` (only the pages the user may open). */
export function Sidebar() {
  const { menu } = useSession();
  const pathname = usePathname();
  const trail = useMemo(() => activeTrail(menu, pathname), [menu, pathname]);
  // Groups the user opened or closed by hand, on top of the ones the current page opens.
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const open = useMemo(() => {
    const set = new Set(trail.keys);
    for (const [key, isOpen] of Object.entries(manual)) {
      if (isOpen) set.add(key);
      else set.delete(key);
    }
    return set;
  }, [trail.keys, manual]);

  const toggle = (key: string) => setManual((m) => ({ ...m, [key]: !open.has(key) }));

  return (
    <nav className="sidebar" aria-label="Main menu">
      <ul className="menu">
        {menu.map((node) => (
          <Item key={node.key} node={node} open={open} toggle={toggle} leaf={trail.leaf} />
        ))}
      </ul>
    </nav>
  );
}
