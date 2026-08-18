(function () {
  'use strict';

  var PHONE = '5562986205474';
  var MESSAGE_PREFIX = 'Olá, vim pelo site e gostaria de ';
  var FLOWER_CONVERSION = 'AW-17338852634/dxBoCIrL4OMcEJrK58tA';
  var GA4_DESTINATION = 'G-EJ6JSMNH8B';
  var FLOWER_PATHS = ['/flores', '/buque', '/presentes'];

  function defaultIntent() {
    var path = window.location.pathname.replace(/\/$/, '') || '/';
    var intents = {
      '/flores': 'conhecer as opções de flores disponíveis hoje',
      '/buque': 'conhecer as opções de buquês disponíveis hoje',
      '/presentes': 'montar um presente personalizado',
      '/cafeteria-uruacu': 'saber mais sobre a cafeteria em Uruaçu',
      '/cardapio': 'tirar uma dúvida sobre o cardápio',
      '/delivery-uruacu': 'fazer um pedido para entrega em Uruaçu',
      '/eventos': 'conversar sobre a realização de um evento'
    };
    return intents[path] || 'falar com a equipe da Angels Coffee Br';
  }

  function cleanIntent(value) {
    var intent = String(value || '').replace(/\+/g, ' ').trim();
    try {
      intent = decodeURIComponent(intent);
    } catch (_) {
      // Keep the original readable value if an old link contains malformed escaping.
    }
    intent = intent
      .replace(/^ol[aá][,!\.\s-]*/i, '')
      .replace(/^oi[!,.\s-]*/i, '')
      .replace(/^vim pelo site e gostaria de\s+/i, '')
      .replace(/^(?:eu\s+)?(?:quero|gostaria de|gostaria|preciso de)\s+/i, '')
      .replace(/[.!?\s]+$/, '')
      .trim();

    if (/^tenho uma d[uú]vida\s+/i.test(intent)) {
      intent = intent.replace(/^tenho uma d[uú]vida\s+/i, 'tirar uma dúvida ');
    }
    if (/^flores no whatsapp$/i.test(intent)) return 'conhecer as opções de flores disponíveis hoje';
    if (!intent || /^(?:falar|pedir|chamar)(?:\s+(?:no|pelo))?\s+whatsapp$/i.test(intent)) return defaultIntent();
    if (/^whatsapp(?:\s*\(|$)/i.test(intent)) return defaultIntent();
    return intent.charAt(0).toLocaleLowerCase('pt-BR') + intent.slice(1);
  }

  function intentFromLink(link) {
    if (link.dataset.whatsappIntent) return cleanIntent(link.dataset.whatsappIntent);
    try {
      var url = new URL(link.href, window.location.href);
      var currentMessage = url.searchParams.get('text');
      if (currentMessage) return cleanIntent(currentMessage);
    } catch (_) {
      // Fall back to the visible CTA text.
    }
    return cleanIntent(link.textContent);
  }

  function normalizeLink(link) {
    var intent = intentFromLink(link);
    var message = MESSAGE_PREFIX + intent + '.';
    link.href = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(message);
    link.dataset.whatsappIntent = intent;
    link.dataset.whatsappMessage = message;
  }

  function normalizeAll(root) {
    var scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('a[href*="wa.me/' + PHONE + '"], a[href*="api.whatsapp.com"]').forEach(normalizeLink);
  }

  function pageName() {
    return window.location.pathname.replace(/^\/+|\/+$/g, '') || 'home';
  }

  function isFlowerLeadPage() {
    var path = window.location.pathname.replace(/\/$/, '') || '/';
    return FLOWER_PATHS.indexOf(path) !== -1;
  }

  normalizeAll(document);
  document.addEventListener('DOMContentLoaded', function () { normalizeAll(document); });

  new MutationObserver(function (records) {
    records.forEach(function (record) {
      record.addedNodes.forEach(function (node) {
        if (node.nodeType !== 1) return;
        if (node.matches && node.matches('a[href*="wa.me"], a[href*="api.whatsapp.com"]')) {
          normalizeLink(node);
        }
        normalizeAll(node);
      });
    });
  }).observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[href*="wa.me"], a[href*="api.whatsapp.com"]');
    if (!link) return;
    normalizeLink(link);
    if (typeof window.gtag !== 'function') return;

    var eventParameters = {
      send_to: GA4_DESTINATION,
      lead_source: 'whatsapp',
      pagina: pageName(),
      whatsapp_intent: link.dataset.whatsappIntent,
      cta_text: link.textContent.trim(),
      page_location: window.location.href
    };
    window.gtag('event', 'generate_lead', eventParameters);
    window.gtag('event', 'contato_whatsapp', eventParameters);

    if (isFlowerLeadPage()) {
      window.gtag('event', 'conversion', { send_to: FLOWER_CONVERSION });
    }
  }, true);
}());
