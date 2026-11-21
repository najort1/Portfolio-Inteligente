import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lucas Vasconcelos | Principal Software Engineer & Cloud Architect",
  description:
    "Portfólio de Engenharia de Software Autônomo com visão dual (Negócios & Técnico), avaliação por IA e Cemitério de CRUD.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased min-h-screen bg-[#090d16] text-[#f3f4f6]">
        {children}
      </body>
    </html>
  );
}
