"use client";

// Marca de onde veio a visita, uma vez por sessão (ver lib/visita.ts).
import { useEffect } from "react";
import { trackEvento } from "@/lib/eventos";
import { registrarOrigemVisita } from "@/lib/visita";

export default function OrigemVisita() {
  useEffect(() => {
    const o = registrarOrigemVisita();
    if (o) trackEvento("visita_entrada", o);
  }, []);
  return null;
}
