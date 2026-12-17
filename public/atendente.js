/* Widget do Atendente com IA (ANDRADE, Estúdio digital).
   Instalação no site do cliente, uma linha antes de </body>:
   <script src="https://andradestudio.dev.br/atendente.js" data-negocio="SLUG" async></script>
   Cria um botão no canto da tela que abre a janela do atendente (iframe).
   Sem cookies, sem rastreio e sem dependências. */
(function () {
  var s = document.currentScript;
  if (!s || window.__atendenteAndrade) return;
  window.__atendenteAndrade = true;
  var slug = (s.getAttribute("data-negocio") || "").toLowerCase();
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return;
  var base = new URL(s.src).origin;
  var rotulo = s.getAttribute("data-rotulo") || "Fale com a gente";

  var css = document.createElement("style");
  css.textContent =
    ".atd-btn{position:fixed;right:20px;bottom:20px;z-index:2147483000;display:flex;align-items:center;gap:8px;min-height:48px;padding:0 20px;border:0;border-radius:999px;background:oklch(22% 0.01 245);color:oklch(98% 0.004 240);font:600 15px/1 system-ui,sans-serif;box-shadow:0 8px 24px oklch(0% 0 0 / 0.25);cursor:pointer;transition:transform .2s}" +
    ".atd-btn:hover{transform:translateY(-2px)}.atd-btn:active{transform:scale(.97)}" +
    ".atd-btn i{width:9px;height:9px;border-radius:50%;background:oklch(72% 0.13 65)}" +
    ".atd-jan{position:fixed;right:20px;bottom:80px;z-index:2147483000;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 110px));border:1px solid oklch(86% 0.006 240);border-radius:18px;overflow:hidden;box-shadow:0 18px 48px oklch(0% 0 0 / 0.28);background:oklch(98% 0.004 240);display:none}" +
    ".atd-jan.atd-aberta{display:block}.atd-jan iframe{width:100%;height:100%;border:0}" +
    "@media (max-width:480px){.atd-jan{right:12px;bottom:76px}.atd-btn{right:12px;bottom:12px}}";
  document.head.appendChild(css);

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "atd-btn";
  btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = '<i aria-hidden="true"></i><span></span>';
  btn.querySelector("span").textContent = rotulo;

  var jan = document.createElement("div");
  jan.className = "atd-jan";
  jan.setAttribute("role", "dialog");
  jan.setAttribute("aria-label", "Atendente virtual");
  var carregado = false;

  btn.addEventListener("click", function () {
    var abrir = !jan.classList.contains("atd-aberta");
    if (abrir && !carregado) {
      var f = document.createElement("iframe");
      f.src = base + "/atendente/w/" + slug;
      f.title = "Atendente virtual";
      f.loading = "lazy";
      jan.appendChild(f);
      carregado = true;
    }
    jan.classList.toggle("atd-aberta", abrir);
    btn.setAttribute("aria-expanded", String(abrir));
    btn.querySelector("span").textContent = abrir ? "Fechar" : rotulo;
  });

  document.body.appendChild(jan);
  document.body.appendChild(btn);
})();
