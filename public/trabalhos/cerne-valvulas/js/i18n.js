/* CERNE: textos da interface em 3 idiomas. Os termos técnicos das fichas vêm do glossário (data.js). */
(function () {
  'use strict';
  var T = {
    pt: {
      'meta.title': 'CERNE Válvulas · Válvulas industriais para exportação',
      'nav.produtos': 'Produtos', 'nav.amostra': 'Pedir amostra', 'nav.fabrica': 'Fábrica', 'nav.idioma': 'Idioma',
      'hero.sobre': 'Fabricante em Sumaré, Brasil · exporta para 11 países',
      'hero.h1': 'Válvulas industriais com ficha técnica no seu idioma.',
      'hero.lead': 'Esfera, gaveta, borboleta e retenção de 1/2" a 24". Baixe a ficha em português, inglês ou espanhol e peça uma amostra para testar na sua linha.',
      'hero.f1': '4 linhas', 'hero.f1s': 'de DN 15 a DN 600', 'hero.f2': '100% testadas', 'hero.f2s': 'estanqueidade antes de sair', 'hero.f3': 'Amostra em 10 dias úteis', 'hero.f3s': 'para importadores e distribuidores',
      'hero.cta': 'Ver os produtos', 'hero.cta2': 'Pedir amostra',
      'prod.sobre': 'Produtos', 'prod.h2': 'Quatro linhas, uma ficha para cada.', 'prod.dica': 'Termos técnicos revisados pela nossa engenharia em cada idioma.',
      'prod.ficha': 'Baixar ficha', 'prod.amostra': 'Pedir amostra', 'prod.pend': 'termo em revisão técnica', 'prod.uso': 'Aplicação',
      'am.sobre': 'Amostra', 'am.h2': 'Teste na sua linha antes de importar.', 'am.lead': 'Enviamos até 20 peças por produto sem custo para importadores e distribuidores. O representante do seu país responde em até 2 dias úteis.',
      'am.empresa': 'Empresa', 'am.contato': 'Seu nome', 'am.email': 'E-mail', 'am.pais': 'País', 'am.paisEsc': 'Escolha o país', 'am.produto': 'Produto', 'am.qtd': 'Quantidade de peças', 'am.uso': 'Onde a válvula vai trabalhar',
      'am.usoPh': 'Ex.: saída de bomba, água a 60 °C', 'am.consent': 'Aceito que a CERNE use estes dados para responder a este pedido.', 'am.enviar': 'Pedir amostra',
      'am.ok': 'Pedido recebido.', 'am.okTxt': '{rep}, representante para {terr}, responde em até 2 dias úteis em {email}.', 'am.outro': 'Pedir outra amostra',
      'erro.empresa': 'Escreva o nome da empresa.', 'erro.contato': 'Escreva o seu nome.', 'erro.email': 'Confira o e-mail.', 'erro.pais': 'Escolha o país.', 'erro.qtd': 'De 1 a 20 peças.', 'erro.consent': 'Precisamos do seu aceite para responder.',
      'fab.sobre': 'Fábrica', 'fab.h2': 'Feitas e testadas em Sumaré, São Paulo.', 'fab.t1': 'Teste de estanqueidade', 'fab.d1': 'Cada válvula passa por teste hidrostático antes de ir para a caixa.', 'fab.t2': 'Rastreio por lote', 'fab.d2': 'O número do lote gravado no corpo leva ao certificado do material.', 'fab.t3': 'Embalagem para exportação', 'fab.d3': 'Caixa de madeira tratada e etiqueta no idioma do destino.',
      'rod.txt': 'CERNE Válvulas · Avenida das Indústrias, Distrito Industrial, Sumaré · export@cerne.example', 'rod.demo': 'Empresa fictícia. Site de demonstração criado por',
      'ficha.titulo': 'Ficha técnica', 'ficha.voltar': '← Voltar ao site', 'ficha.imprimir': 'Imprimir ou salvar em PDF', 'ficha.emitida': 'Emitida em', 'ficha.nota': 'Valores de referência. Confirme a aplicação com a engenharia antes da compra.', 'ficha.pend': 'Termo em revisão técnica neste idioma.', 'ficha.codigo': 'Código'
    },
    en: {
      'meta.title': 'CERNE Valves · Industrial valves for export',
      'nav.produtos': 'Products', 'nav.amostra': 'Request a sample', 'nav.fabrica': 'Factory', 'nav.idioma': 'Language',
      'hero.sobre': 'Manufacturer in Sumaré, Brazil · exports to 11 countries',
      'hero.h1': 'Industrial valves with data sheets in your language.',
      'hero.lead': 'Ball, gate, butterfly and check valves from 1/2" to 24". Download the data sheet in English, Spanish or Portuguese and request a sample to test on your line.',
      'hero.f1': '4 product lines', 'hero.f1s': 'from DN 15 to DN 600', 'hero.f2': '100% tested', 'hero.f2s': 'leak-tested before shipping', 'hero.f3': 'Samples in 10 business days', 'hero.f3s': 'for importers and distributors',
      'hero.cta': 'See the products', 'hero.cta2': 'Request a sample',
      'prod.sobre': 'Products', 'prod.h2': 'Four product lines, one data sheet each.', 'prod.dica': 'Technical terms reviewed by our engineering team in every language.',
      'prod.ficha': 'Download data sheet', 'prod.amostra': 'Request a sample', 'prod.pend': 'term under technical review', 'prod.uso': 'Application',
      'am.sobre': 'Samples', 'am.h2': 'Test it on your line before you import.', 'am.lead': 'We ship up to 20 pieces per product free of charge to importers and distributors. The representative for your country replies within 2 business days.',
      'am.empresa': 'Company', 'am.contato': 'Your name', 'am.email': 'Email', 'am.pais': 'Country', 'am.paisEsc': 'Choose your country', 'am.produto': 'Product', 'am.qtd': 'Number of pieces', 'am.uso': 'Where the valve will work',
      'am.usoPh': 'E.g. pump discharge, water at 60 °C', 'am.consent': 'I agree that CERNE may use this data to answer this request.', 'am.enviar': 'Request a sample',
      'am.ok': 'Request received.', 'am.okTxt': '{rep}, our representative for {terr}, will reply within 2 business days at {email}.', 'am.outro': 'Request another sample',
      'erro.empresa': 'Enter the company name.', 'erro.contato': 'Enter your name.', 'erro.email': 'Check the email address.', 'erro.pais': 'Choose a country.', 'erro.qtd': 'From 1 to 20 pieces.', 'erro.consent': 'We need your consent to reply.',
      'fab.sobre': 'Factory', 'fab.h2': 'Made and tested in Sumaré, São Paulo.', 'fab.t1': 'Leak testing', 'fab.d1': 'Every valve goes through a hydrostatic test before it is boxed.', 'fab.t2': 'Batch traceability', 'fab.d2': 'The batch number cast on the body leads to the material certificate.', 'fab.t3': 'Export packaging', 'fab.d3': 'Treated wooden crates and labels in the destination language.',
      'rod.txt': 'CERNE Valves · Avenida das Indústrias, Distrito Industrial, Sumaré, Brazil · export@cerne.example', 'rod.demo': 'Fictitious company. Demo website built by',
      'ficha.titulo': 'Data sheet', 'ficha.voltar': '← Back to the website', 'ficha.imprimir': 'Print or save as PDF', 'ficha.emitida': 'Issued on', 'ficha.nota': 'Reference values. Confirm the application with our engineers before ordering.', 'ficha.pend': 'Term under technical review in this language.', 'ficha.codigo': 'Code'
    },
    es: {
      'meta.title': 'CERNE Válvulas · Válvulas industriales para exportación',
      'nav.produtos': 'Productos', 'nav.amostra': 'Pedir muestra', 'nav.fabrica': 'Fábrica', 'nav.idioma': 'Idioma',
      'hero.sobre': 'Fabricante en Sumaré, Brasil · exporta a 11 países',
      'hero.h1': 'Válvulas industriales con ficha técnica en su idioma.',
      'hero.lead': 'Bola, compuerta, mariposa y retención de 1/2" a 24". Descargue la ficha en español, inglés o portugués y pida una muestra para probar en su línea.',
      'hero.f1': '4 líneas', 'hero.f1s': 'de DN 15 a DN 600', 'hero.f2': '100% probadas', 'hero.f2s': 'estanqueidad antes de salir', 'hero.f3': 'Muestra en 10 días hábiles', 'hero.f3s': 'para importadores y distribuidores',
      'hero.cta': 'Ver los productos', 'hero.cta2': 'Pedir muestra',
      'prod.sobre': 'Productos', 'prod.h2': 'Cuatro líneas, una ficha para cada una.', 'prod.dica': 'Términos técnicos revisados por nuestra ingeniería en cada idioma.',
      'prod.ficha': 'Descargar ficha', 'prod.amostra': 'Pedir muestra', 'prod.pend': 'término en revisión técnica', 'prod.uso': 'Aplicación',
      'am.sobre': 'Muestras', 'am.h2': 'Pruebe en su línea antes de importar.', 'am.lead': 'Enviamos hasta 20 piezas por producto sin costo a importadores y distribuidores. El representante de su país responde en hasta 2 días hábiles.',
      'am.empresa': 'Empresa', 'am.contato': 'Su nombre', 'am.email': 'Correo electrónico', 'am.pais': 'País', 'am.paisEsc': 'Elija el país', 'am.produto': 'Producto', 'am.qtd': 'Cantidad de piezas', 'am.uso': 'Dónde trabajará la válvula',
      'am.usoPh': 'Ej.: salida de bomba, agua a 60 °C', 'am.consent': 'Acepto que CERNE use estos datos para responder a este pedido.', 'am.enviar': 'Pedir muestra',
      'am.ok': 'Pedido recibido.', 'am.okTxt': '{rep}, representante para {terr}, responde en hasta 2 días hábiles en {email}.', 'am.outro': 'Pedir otra muestra',
      'erro.empresa': 'Escriba el nombre de la empresa.', 'erro.contato': 'Escriba su nombre.', 'erro.email': 'Revise el correo electrónico.', 'erro.pais': 'Elija el país.', 'erro.qtd': 'De 1 a 20 piezas.', 'erro.consent': 'Necesitamos su aceptación para responder.',
      'fab.sobre': 'Fábrica', 'fab.h2': 'Hechas y probadas en Sumaré, São Paulo.', 'fab.t1': 'Prueba de estanqueidad', 'fab.d1': 'Cada válvula pasa por una prueba hidrostática antes de embalarse.', 'fab.t2': 'Trazabilidad por lote', 'fab.d2': 'El número de lote grabado en el cuerpo lleva al certificado del material.', 'fab.t3': 'Embalaje de exportación', 'fab.d3': 'Caja de madera tratada y etiqueta en el idioma de destino.',
      'rod.txt': 'CERNE Válvulas · Avenida das Indústrias, Distrito Industrial, Sumaré, Brasil · export@cerne.example', 'rod.demo': 'Empresa ficticia. Sitio de demostración creado por',
      'ficha.titulo': 'Ficha técnica', 'ficha.voltar': '← Volver al sitio', 'ficha.imprimir': 'Imprimir o guardar en PDF', 'ficha.emitida': 'Emitida el', 'ficha.nota': 'Valores de referencia. Confirme la aplicación con ingeniería antes de comprar.', 'ficha.pend': 'Término en revisión técnica en este idioma.', 'ficha.codigo': 'Código'
    }
  };
  var LK = 'cerne-idioma';
  function inicial() {
    var q = (location.search.match(/[?&]l=(pt|en|es)/) || [])[1]; if (q) return q;
    try { var s = localStorage.getItem(LK); if (s && T[s]) return s; } catch (x) {}
    var n = (navigator.language || 'pt').slice(0, 2); return T[n] ? n : 'en';
  }
  var atual = inicial();
  function t(k, vars) { var s = (T[atual] && T[atual][k]) || T.pt[k] || k; if (vars) Object.keys(vars).forEach(function (v) { s = s.split('{' + v + '}').join(vars[v]); }); return s; }
  function aplicar(raiz) {
    document.documentElement.lang = atual === 'pt' ? 'pt-BR' : atual;
    (raiz || document).querySelectorAll('[data-t]').forEach(function (el) { el.textContent = t(el.getAttribute('data-t')); });
    (raiz || document).querySelectorAll('[data-t-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-t-ph'))); });
    if (T[atual]['meta.title'] && !document.body.hasAttribute('data-sem-titulo')) document.title = t('meta.title');
  }
  function mudar(l) { if (!T[l]) return; atual = l; try { localStorage.setItem(LK, l); } catch (x) {} aplicar(); document.dispatchEvent(new CustomEvent('idioma', { detail: l })); }
  window.CERNE_I18N = { t: t, aplicar: aplicar, mudar: mudar, get lang() { return atual; } };
})();
