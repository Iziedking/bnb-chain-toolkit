import { ReactNode } from "react";
import { Web3Provider } from "@/providers/Web3Provider";
import { BscMiddlewareProvider } from "@/providers/BscMiddlewareProvider";
import { ChainPreferenceProvider } from "@/providers/ChainPreferenceProvider";
import "./globals.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Web3Provider>
          <ChainPreferenceProvider>
            <BscMiddlewareProvider testnet={true}>
              {children}
            </BscMiddlewareProvider>
          </ChainPreferenceProvider>
        </Web3Provider>
      </body>
    </html>
  );
}