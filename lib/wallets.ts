"use client";

import { useEffect, useState } from "react";
import { getWallets } from "@wallet-standard/app";
import type { Wallet, WalletAccount } from "@wallet-standard/base";

export type ConnectFeature = {
  connect: () => Promise<{ accounts: readonly WalletAccount[] }>;
};

export function useSolanaWallets() {
  const [wallets, setWallets] = useState<readonly Wallet[]>([]);
  useEffect(() => {
    const api = getWallets();
    const update = () =>
      setWallets(
        api
          .get()
          .filter(
            (w) =>
              w.chains.some((c) => c.startsWith("solana:")) &&
              "standard:connect" in w.features,
          ),
      );
    update();
    const offRegister = api.on("register", update);
    const offUnregister = api.on("unregister", update);
    return () => {
      offRegister();
      offUnregister();
    };
  }, []);
  return wallets;
}

export type SignMessageFeature = {
  signMessage: (
    ...inputs: { account: WalletAccount; message: Uint8Array }[]
  ) => Promise<readonly { signature: Uint8Array }[]>;
};
