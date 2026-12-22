// What the app frame needs from the site it belongs to. The frame has no pages, addresses or
// server calls of its own: the build points "#host" at a module that exports `host` (see demo/).
import type { Component, Ref } from "vue";
import type { RouteComponent } from "vue-router";

export type Section = {
  key: string;
  label: string;
  /** Same path as on the site; the app adds its own base in front. */
  path: string;
  /** A section without a page opens on the site, in the browser. */
  page?: RouteComponent | (() => Promise<unknown>);
  /** Gets a tab of its own between the home and the "all features" tab. */
  tab?: boolean;
  icon?: Component;
};

export type Tile = { key: string; label: string; href: string; icon?: Component; external?: boolean };
export type TileGroup = { key: string; label: string; tiles: Tile[] };
export type User = { name: string; detail: string; portrait: string | null };

export type Session = {
  user: Ref<User | null>;
  loading: Ref<boolean>;
  /** Changes with the account; page state never survives a change. */
  epoch: Ref<string | number>;
  /** One line above every page, such as "connection lost"; `retry` offers a new attempt. */
  notice: Ref<{ text: string; retry: boolean } | null>;
  /** What this account may open. */
  groups: Ref<TileGroup[]>;
  /** True once the account is known to have no access to the section. */
  denied(key: string): boolean;
  /** Entries of the account page. */
  links: Ref<{ label: string; href: string }[]>;
  signingOut: Ref<boolean>;
  signIn(returnTo?: string): void;
  signOut(): void;
};

export type AppHost = {
  sections: readonly Section[];
  /** A composable: called in the setup of each part of the frame that shows account data. */
  useSession(): Session;
  /** Wraps every page and renders its slot only when the server has allowed the page. */
  Gate: Component;
  /** Shown at the end of the title bar, such as notifications. */
  Actions?: Component;
  /** The app was opened / closed / brought back after a while. */
  open(): void;
  close(): void;
  refresh(): void;
};
