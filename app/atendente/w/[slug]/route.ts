// GET /atendente/w/<slug>: a janela do atendente que o widget
// (public/atendente.js) abre num iframe no site do cliente.
// HTML próprio, leve e sem o layout do site. Os headers são definidos aqui:
// frame-ancestors lista só os domínios cadastrados do negócio, então outro
// site não consegue exibir este atendente (e gastar a cota de IA dele).
// Slugs dos negócios de demonstração também abrem, só dentro do próprio site.

import { buscarNegocio } from "@/lib/atendente/banco";
import { PERFIS_DEMO } from "@/lib/atendente/perfis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string,
  );
}

function ancestrais(dominios: string[], demo: boolean): string {
  const dev = process.env.NODE_ENV === "development" ? " http://localhost:*" : "";
  if (demo) return `'self'${dev}`;
  if (!dominios.length) return `'self' https:${dev}`;
  const lista = dominios.flatMap((d) => {
    const limpo = d.replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
    return /^[a-z0-9.-]+$/i.test(limpo) ? [`https://${limpo}`, `https://*.${limpo}`] : [];
  });
  return `'self' ${lista.join(" ")}${dev}`;
}

function naoEncontrado() {
  return new Response("Atendente não encontrado.", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8", "x-content-type-options": "nosniff" },
  });
}

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const demo = PERFIS_DEMO.find((p) => p.slug === slug);
  const negocio = demo ? null : await buscarNegocio(slug);
  if (!demo && !negocio) return naoEncontrado();

  const nome = demo?.nome ?? negocio!.nome;
  const saudacao = demo?.saudacao ?? `Olá! Sou o atendente virtual de ${nome}. Como posso ajudar?`;
  const chave = demo ? { demo: slug } : { negocio: slug };
  const nonce = crypto.randomUUID().replace(/-/g, "");

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Atendente de ${esc(nome)}</title>
<style>
:root{--bg:oklch(98% 0.004 240);--fundo:oklch(94% 0.006 240);--ink:oklch(22% 0.01 245);--muted:oklch(45% 0.01 245);--linha:oklch(86% 0.006 240);--warm:oklch(72% 0.13 65);color-scheme:light}
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);background:var(--bg);display:grid;grid-template-rows:auto 1fr auto auto}
header{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--linha)}
header b{display:block;font-weight:600}header small{color:var(--muted);font-size:12px}
.ponto{width:9px;height:9px;border-radius:50%;background:var(--warm);flex:none}
ol{list-style:none;margin:0;padding:16px;display:flex;flex-direction:column;gap:8px;overflow-y:auto}
li{max-width:85%;padding:9px 13px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere}
.a{align-self:flex-start;background:var(--fundo);border-bottom-left-radius:4px}
.c{align-self:flex-end;background:var(--ink);color:var(--bg);border-bottom-right-radius:4px}
.d{color:var(--muted);font-style:italic}
form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid var(--linha)}
input{flex:1;min-width:0;min-height:44px;border:1px solid var(--linha);border-radius:999px;padding:0 14px;font:inherit;color:var(--ink);background:var(--bg)}
button{min-height:44px;padding:0 18px;border:0;border-radius:999px;background:var(--ink);color:var(--bg);font:inherit;cursor:pointer}
button:disabled{opacity:.4;cursor:default}
p{margin:0;padding:0 14px 10px;font-size:11.5px;color:var(--muted)}
</style>
</head>
<body>
<header><span class="ponto" aria-hidden="true"></span><span><b>${esc(nome)}</b><small>Atendente virtual com IA</small></span></header>
<ol id="m" aria-live="polite"></ol>
<form id="f"><label for="t" style="position:absolute;left:-9999px">Sua mensagem</label><input id="t" maxlength="500" autocomplete="off" placeholder="Escreva sua mensagem"><button id="b">Enviar</button></form>
<p>Respostas automáticas. Se você deixar seu contato, ${esc(nome)} poderá falar com você sobre o seu pedido.</p>
<script nonce="${nonce}">
(function(){
var chave=${JSON.stringify(chave)};
var msgs=[{papel:"atendente",texto:${JSON.stringify(saudacao)}}];
var m=document.getElementById("m"),f=document.getElementById("f"),t=document.getElementById("t"),b=document.getElementById("b");
function desenhar(dig){m.innerHTML="";msgs.forEach(function(x){var li=document.createElement("li");li.className=x.papel==="cliente"?"c":"a";li.textContent=x.texto;m.appendChild(li)});if(dig){var d=document.createElement("li");d.className="a d";d.textContent="digitando...";m.appendChild(d)}m.scrollTop=m.scrollHeight}
desenhar(false);
f.addEventListener("submit",function(e){e.preventDefault();var v=t.value.trim();if(!v||b.disabled)return;msgs.push({papel:"cliente",texto:v.slice(0,500)});t.value="";b.disabled=true;desenhar(true);
var corpo=Object.assign({mensagens:msgs.slice(-12)},chave);
fetch("/api/atendente/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(corpo)}).then(function(r){return r.json()}).then(function(d){msgs.push({papel:"atendente",texto:d.resposta||d.erro||"Não consegui responder agora."})}).catch(function(){msgs.push({papel:"atendente",texto:"Sem conexão. Tente de novo."})}).then(function(){b.disabled=false;desenhar(false);t.focus()})});
})();
</script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "strict-transport-security": "max-age=63072000; includeSubDomains",
      "content-security-policy": [
        "default-src 'none'",
        `script-src 'nonce-${nonce}'`,
        "style-src 'unsafe-inline'",
        "connect-src 'self'",
        "base-uri 'none'",
        "form-action 'self'",
        `frame-ancestors ${ancestrais(negocio?.dominios ?? [], !!demo)}`,
      ].join("; "),
    },
  });
}
