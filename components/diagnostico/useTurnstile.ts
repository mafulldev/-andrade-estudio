"use client";

// Hook compartilhado do Cloudflare Turnstile (modo execute): monta o widget
// num slot invisível e entrega um token sob demanda, com timeout de 8s.
// Consumido pelo Consultor (/diagnostico) e pelo fluxo de pedido (/pedido).
// Sem NEXT_PUBLIC_TURNSTILE_SITE_KEY (dev), devolve token nulo e o servidor
// pula a checagem com aviso.

import { useCallback, useEffect, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      execute: (id: string) => void;
      reset: (id: string) => void;
    };
  }
}

const SITEKEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export function useTurnstile() {
  const slotRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<string | null>(null);
  const resolverRef = useRef<((t: string | null) => void) | null>(null);

  useEffect(() => {
    if (!SITEKEY) return;
    const montar = () => {
      if (!window.turnstile || !slotRef.current || widgetRef.current) return;
      widgetRef.current = window.turnstile.render(slotRef.current, {
        sitekey: SITEKEY,
        execution: "execute",
        callback: (token: string) => {
          resolverRef.current?.(token);
          resolverRef.current = null;
        },
        "error-callback": () => {
          resolverRef.current?.(null);
          resolverRef.current = null;
        },
      });
    };
    if (window.turnstile) {
      montar();
      return;
    }
    const existente = document.getElementById("turnstile-api");
    if (existente) {
      existente.addEventListener("load", montar);
      return;
    }
    const script = document.createElement("script");
    script.id = "turnstile-api";
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = montar;
    document.head.appendChild(script);
  }, []);

  const obterToken = useCallback(() => {
    return new Promise<string | null>((resolver) => {
      if (!SITEKEY || !window.turnstile || !widgetRef.current) {
        resolver(null);
        return;
      }
      resolverRef.current = resolver;
      try {
        window.turnstile.execute(widgetRef.current);
      } catch {
        resolver(null);
        resolverRef.current = null;
      }
      window.setTimeout(() => {
        if (resolverRef.current) {
          resolverRef.current(null);
          resolverRef.current = null;
        }
      }, 8000);
    });
  }, []);

  return { slotRef, obterToken };
}
