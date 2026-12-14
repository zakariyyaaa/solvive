"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Wallet } from "@wallet-standard/base";
import type { Me } from "@/lib/levelRules";
import type { ConnectFeature, SignMessageFeature } from "@/lib/wallets";

type AccountState = {
  me: Me | null;
  busy: boolean;
  error: string | null;
  signIn: (wallet: Wallet) => Promise<void>;
  signOut: () => Promise<void>;
};

const AccountContext = createContext<AccountState | null>(null);

export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error("useAccount needs <AccountProvider>.");
  return value;
}

const toBase64 = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...Array.from(bytes)));

// A visitor counts once per tab session, so reloading the page sends nothing.
function reportReferral() {
  const ref = new URLSearchParams(location.search).get("ref");
  if (!ref || sessionStorage.getItem(`ref:${ref}`)) return;
  sessionStorage.setItem(`ref:${ref}`, "1");
  fetch("/api/ref", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ref }),
  }).catch(() => {});
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    reportReferral();
    fetch("/api/me")
      .then((r) => r.json())
      .then(setMe)
      .catch(() => {});
  }, []);

  const signIn = useCallback(async (wallet: Wallet) => {
    setBusy(true);
    setError(null);
    try {
      const { accounts } = await (
        wallet.features["standard:connect"] as ConnectFeature
      ).connect();
      const account = accounts[0];
      if (!account) throw new Error("The wallet shared no account.");
      const signer = wallet.features["solana:signMessage"] as
        SignMessageFeature | undefined;
      if (!signer) throw new Error(`${wallet.name} can't sign messages.`);

      const nonce = await fetch(
        `/api/auth/nonce?address=${encodeURIComponent(account.address)}`,
      ).then((r) => r.json());
      if (!nonce.message) throw new Error(nonce.error ?? "Sign-in failed.");
      const [signed] = await signer.signMessage({
        account,
        message: new TextEncoder().encode(nonce.message),
      });
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          address: account.address,
          signature: toBase64(signed.signature),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Sign-in failed.");
      setMe(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setMe(null);
  }, []);

  return (
    <AccountContext.Provider value={{ me, busy, error, signIn, signOut }}>
      {children}
    </AccountContext.Provider>
  );
}

export function inviteLink(me: Me | null, path = "/") {
  const url = new URL(path, location.origin);
  if (me) url.searchParams.set("ref", me.address);
  return url.toString();
}
