import type { Metadata } from "next";
import "./globals.css";
import { PersonaProvider } from "@/context/persona-context";

export const metadata: Metadata = {
  title: "Portfólio de Engenharia de Software Autônomo",
  description:
    "Portfólio de Engenharia de Software com visão dual (Negócios & Técnico), avaliação por IA e Cemitério de CRUD.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased min-h-screen bg-[#090d16] text-[#f3f4f6]">
        <PersonaProvider>{children}</PersonaProvider>
      </body>
    </html>
  );
}
