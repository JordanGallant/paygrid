"use client";

/**
 * WalletProviders — wraps the app with EVM (wagmi + RainbowKit) and Solana
 * (wallet-adapter) provider context, plus a shared TanStack QueryClient.
 *
 * EVM chains: Base mainnet (8453) + Tempo mainnet (4217)
 * Solana: mainnet-beta (override with NEXT_PUBLIC_SOLANA_RPC_URL)
 */

import { ReactNode, useMemo } from "react";
import { WagmiProvider, http } from "wagmi";
import { base } from "wagmi/chains";
import { defineChain } from "viem";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RainbowKitProvider,
  getDefaultConfig,
  darkTheme,
} from "@rainbow-me/rainbowkit";
import "@rainbow-me/rainbowkit/styles.css";

import {
  ConnectionProvider,
  WalletProvider as SolanaWalletProvider,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import {
  PhantomWalletAdapter,
  SolflareWalletAdapter,
} from "@solana/wallet-adapter-wallets";
import { clusterApiUrl } from "@solana/web3.js";
import "@solana/wallet-adapter-react-ui/styles.css";

export const tempo = defineChain({
  id: 4217,
  name: "Tempo",
  nativeCurrency: { name: "Tempo USD", symbol: "USD", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.tempo.xyz"] } },
  blockExplorers: {
    default: { name: "Tempo Explorer", url: "https://explore.tempo.xyz" },
  },
  testnet: false,
});

const WC_PROJECT_ID =
  process.env.NEXT_PUBLIC_WC_PROJECT_ID || "PLACEHOLDER_WC_ID";

const wagmiConfig = getDefaultConfig({
  appName: "Paygrid",
  projectId: WC_PROJECT_ID,
  chains: [base, tempo],
  transports: {
    [base.id]: http(),
    [tempo.id]: http("https://rpc.tempo.xyz"),
  },
  ssr: true,
});

const paygridRainbowTheme = darkTheme({
  accentColor: "#8b7ef2",
  accentColorForeground: "#0a0814",
  borderRadius: "medium",
  fontStack: "system",
  overlayBlur: "small",
});

export default function WalletProviders({ children }: { children: ReactNode }) {
  const queryClient = useMemo(() => new QueryClient(), []);

  const solanaEndpoint = useMemo(() => {
    const override = process.env.NEXT_PUBLIC_SOLANA_RPC_URL;
    return override || clusterApiUrl("mainnet-beta");
  }, []);

  const solanaWallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter()],
    [],
  );

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider theme={paygridRainbowTheme} modalSize="compact">
          <ConnectionProvider endpoint={solanaEndpoint}>
            <SolanaWalletProvider wallets={solanaWallets} autoConnect>
              <WalletModalProvider>{children}</WalletModalProvider>
            </SolanaWalletProvider>
          </ConnectionProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
