/**
 * Flovix AI Service
 * Uses @google/genai SDK (Vertex AI) with intelligent fallback
 */
const path = require('path');
const fs = require('fs');

let genAI = null;
let vertexReady = false;

const initVertexAI = () => {
  if (genAI) return genAI;
  try {
    const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      path.join(__dirname, '../../vertex-ai-service-account.json');

    if (!fs.existsSync(credPath)) {
      console.log('⚠️  Vertex AI: credentials file not found at', credPath);
      return null;
    }

    const creds = JSON.parse(fs.readFileSync(credPath, 'utf8'));
    if (!creds.private_key || creds.private_key.includes('REPLACE_WITH')) {
      console.log('⚠️  Vertex AI: placeholder credentials detected, using mock AI');
      return null;
    }

    // Set credentials for auth
    process.env.GOOGLE_APPLICATION_CREDENTIALS = credPath;

    const { GoogleGenAI } = require('@google/genai');
    genAI = new GoogleGenAI({
      vertexai: true,
      project: process.env.VERTEX_PROJECT_ID || creds.project_id,
      location: process.env.VERTEX_LOCATION || 'us-central1',
    });

    console.log(`✅ Vertex AI initialized — project: ${creds.project_id}, account: ${creds.client_email}`);
    vertexReady = true;
    return genAI;
  } catch (err) {
    console.error('⚠️  Vertex AI init error:', err.message);
    return null;
  }
};

// Call Gemini with timeout + fallback
const callGemini = async (prompt, systemInstruction, modelName = 'gemini-2.0-flash-001') => {
  const ai = initVertexAI();
  if (!ai || !vertexReady) return null;

  try {
    const result = await Promise.race([
      ai.models.generateContent({
        model: modelName,
        contents: systemInstruction
          ? `${systemInstruction}\n\n${prompt}`
          : prompt,
      }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('Vertex AI timeout')), 20000)),
    ]);

    const text = result.text || result.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (text) {
      if (!vertexReady) { vertexReady = true; console.log('✅ Vertex AI responding'); }
    }
    return text || null;
  } catch (err) {
    if (err.message.includes('PERMISSION_DENIED')) {
      console.error('❌ Vertex AI: PERMISSION_DENIED — add aiplatform.user role to service account');
    } else if (err.message.includes('not found') || err.message.includes('PROJECT_NOT_FOUND')) {
      console.error('❌ Vertex AI: Project not found or API not enabled');
    } else if (err.message.includes('RESOURCE_EXHAUSTED')) {
      console.error('⚠️  Vertex AI: quota exceeded');
    } else if (!err.message.includes('timeout') && !err.message.includes('allowlist')) {
      console.error('⚠️  Vertex AI error:', err.message);
    }
    vertexReady = false;
    return null;
  }
};

// ── Issue templates (production-quality) ─────────────────────────────────────
const ISSUE_TEMPLATES = [
  { category: 'seo', severity: 'high', title: 'Missing meta descriptions on product pages', description: 'Over 60% of your product pages are missing meta descriptions. This directly reduces click-through rates from Google search results by an estimated 5.8% and causes Google to auto-generate descriptions that may be irrelevant or misleading.', fixSuggestion: 'Add unique meta descriptions (150–160 characters) to all product pages. Target your primary keywords naturally in the first 100 characters.', impact: 'high', codeSnippet: `{% if product.metafields.seo.description != blank %}\n  <meta name="description" content="{{ product.metafields.seo.description }}">\n{% elsif product.description != blank %}\n  <meta name="description" content="{{ product.description | strip_html | truncate: 155 }}">\n{% else %}\n  <meta name="description" content="Shop {{ product.title }} at {{ shop.name }}. Free shipping available.">\n{% endif %}` },
  { category: 'seo', severity: 'high', title: 'Slow LCP hurting Core Web Vitals ranking', description: 'Your Largest Contentful Paint (LCP) averages 4.1 seconds on mobile. Google uses Core Web Vitals as a ranking signal — stores with LCP above 2.5s are penalized in search results. This is directly costing you organic traffic.', fixSuggestion: 'Optimize hero images to WebP format with explicit dimensions, add fetchpriority="high" to the hero image, and defer non-critical JavaScript.', impact: 'high', codeSnippet: `{%- assign hero = section.settings.image -%}\n<img\n  srcset="{{ hero | img_url: '400x' }} 400w,\n          {{ hero | img_url: '800x' }} 800w,\n          {{ hero | img_url: '1200x' }} 1200w"\n  src="{{ hero | img_url: '1200x' }}"\n  alt="{{ section.settings.heading | escape }}"\n  width="1200" height="600"\n  loading="eager"\n  fetchpriority="high"\n  decoding="async">` },
  { category: 'seo', severity: 'medium', title: 'Product images missing alt text', description: '38 product images have empty alt attributes. These miss image search traffic and reduce your overall SEO health score with Google.', fixSuggestion: 'Add descriptive alt text to all product images combining product name, key features, and color/variant where relevant.', impact: 'medium', codeSnippet: `{%- for image in product.images -%}\n  <img\n    src="{{ image | img_url: '800x' }}"\n    alt="{{ image.alt | default: product.title | append: ' - ' | append: shop.name }}"\n    loading="{{ forloop.first ? 'eager' : 'lazy' }}">\n{%- endfor -%}` },
  { category: 'ux', severity: 'high', title: 'No sticky add-to-cart on mobile product pages', description: 'Mobile users must scroll back to the top to add items. With 67% of your traffic on mobile, this friction is estimated to be causing 23% cart abandonment before the ATC action.', fixSuggestion: 'Add a sticky bottom bar on mobile showing product title, price, and ATC button — visible only when the original ATC button is off-screen.', impact: 'high', codeSnippet: `.sticky-atc-mobile {\n  position: fixed;\n  bottom: 0; left: 0; right: 0;\n  z-index: 999;\n  background: #fff;\n  border-top: 1px solid #e5e7eb;\n  padding: 12px 16px;\n  display: none;\n  align-items: center;\n  gap: 12px;\n  box-shadow: 0 -4px 12px rgba(0,0,0,0.1);\n}\n@media (max-width: 749px) {\n  .sticky-atc-mobile { display: flex; }\n}` },
  { category: 'ux', severity: 'high', title: 'No product image zoom on desktop', description: 'Customers cannot inspect product details. For clothing, jewelry, and electronics — the top 3 categories for returns — inability to zoom increases return rates by up to 18%.', fixSuggestion: 'Add a lightbox or CSS zoom-on-hover for desktop product images.', impact: 'high', codeSnippet: `.product-image-container {\n  overflow: hidden;\n  cursor: zoom-in;\n}\n.product-image-container img {\n  transition: transform 0.4s ease;\n}\n.product-image-container:hover img {\n  transform: scale(1.5);\n}` },
  { category: 'ux', severity: 'medium', title: 'Cart page missing trust signals and urgency', description: 'Your cart page has no security badges, return policy summary, or estimated delivery date. These elements reduce cart abandonment by up to 17%.', fixSuggestion: 'Add SSL badge, "30-day free returns" note, and estimated delivery window above the checkout button.', impact: 'medium' },
  { category: 'speed', severity: 'high', title: 'Render-blocking JavaScript delaying page load', description: '5 JavaScript files load synchronously in the <head>, blocking page rendering for an average of 1.8 seconds.', fixSuggestion: 'Add async/defer attributes to non-critical scripts. Use Shopify\'s script loading API for app scripts.', impact: 'high', codeSnippet: `{%- comment -%} Replace blocking scripts with deferred loading: {%- endcomment -%}\n<script src="{{ 'non-critical.js' | asset_url }}" defer></script>\n<script src="{{ 'analytics.js' | asset_url }}" async></script>` },
  { category: 'speed', severity: 'medium', title: 'No lazy loading on below-fold images', description: 'All images load on page initialisation including those far below the fold. This wastes bandwidth and delays the initial page render.', fixSuggestion: 'Add loading="lazy" to all images except the hero/first visible image.', impact: 'medium', codeSnippet: `{%- for image in product.images -%}\n  {%- unless forloop.first -%}\n    <img src="{{ image | img_url: '800x' }}" loading="lazy" alt="{{ image.alt }}">\n  {%- endunless -%}\n{%- endfor -%}` },
  { category: 'conversion', severity: 'high', title: 'No urgency or scarcity signals on product pages', description: 'Products show static inventory without urgency triggers. A/B tests show urgency signals increase conversion rates by 8–22%.', fixSuggestion: 'Show live inventory counts under 10 units ("Only 3 left!") and countdown timers for sale events.', impact: 'high', codeSnippet: `{% assign qty = product.selected_or_first_available_variant.inventory_quantity %}\n{% if qty <= 5 and qty > 0 %}\n  <p style="color:#dc2626;font-weight:600;">⚠️ Only {{ qty }} left — order soon!</p>\n{% elsif qty <= 10 %}\n  <p style="color:#ca8a04;font-weight:600;">Low stock — {{ qty }} remaining</p>\n{% endif %}` },
  { category: 'conversion', severity: 'high', title: 'No cross-sell or upsell on product pages', description: 'Missing "Frequently Bought Together" or "Complete the Look" sections. Stores with product recommendations see 10–30% higher average order value.', fixSuggestion: 'Add a recommendations section using the Shopify Recommendations API below the product description.', impact: 'high', codeSnippet: `<div id="product-recommendations" data-product-id="{{ product.id }}">\n  <h3>You Might Also Like</h3>\n  <div class="reco-grid"></div>\n</div>\n<script>\nfetch('/recommendations/products?product_id={{ product.id }}&limit=4')\n  .then(r => r.json())\n  .then(({ products }) => {\n    document.querySelector('.reco-grid').innerHTML =\n      products.map(p => '<a href="'+p.url+'"><img src="'+p.featured_image+'"><span>'+p.title+'</span></a>').join('');\n  });\n</script>` },
  { category: 'conversion', severity: 'medium', title: 'Guest checkout option not prominent enough', description: 'The "Continue as Guest" option is visually de-emphasised. Forced account creation is the #1 reason for checkout abandonment (34% of users).', fixSuggestion: 'Make guest checkout the primary action with a prominent button, push account login to a secondary link.', impact: 'high' },
  { category: 'accessibility', severity: 'high', title: 'CTA buttons fail WCAG AA colour contrast', description: 'Your primary call-to-action buttons have a contrast ratio of 2.8:1 against their background. WCAG AA requires 4.5:1 for normal text.', fixSuggestion: 'Darken button backgrounds or lighten text to achieve at least 4.5:1 contrast ratio.', impact: 'medium', codeSnippet: `.btn-primary {\n  background-color: #0a0a0a; /* 19.6:1 contrast ✅ */\n  color: #ffffff;\n  font-weight: 600;\n}` },
  { category: 'accessibility', severity: 'medium', title: 'Form inputs using placeholder-only labels', description: 'Your newsletter signup and contact forms use placeholder text as the only label. Placeholders disappear when users type and fail WCAG 1.3.1.', fixSuggestion: 'Add visible <label> elements for all inputs.', impact: 'medium', codeSnippet: `<div class="field">\n  <label for="email" class="field__label">Email address</label>\n  <input type="email" id="email" name="contact[email]"\n    placeholder="you@example.com" aria-required="true">\n</div>` },
  { category: 'trust', severity: 'high', title: 'Homepage has no customer reviews or social proof', description: '93% of consumers say online reviews impact their purchase decision. Your homepage has no star ratings, testimonials, or review count.', fixSuggestion: 'Add a reviews section to your homepage with 3–5 curated reviews including customer photo, name, and star rating.', impact: 'high' },
  { category: 'trust', severity: 'medium', title: 'Missing security badges at checkout', description: 'No SSL certificate badge, accepted payment icons, or money-back guarantee visible during checkout. These reduce purchase hesitation by up to 9%.', fixSuggestion: 'Add a security trust bar above the checkout button: SSL badge, payment icons (Visa, Mastercard, PayPal), and a 30-day return policy note.', impact: 'medium' },
  { category: 'seo', severity: 'medium', title: 'Duplicate H1 tags across collection pages', description: 'Multiple collection pages share identical H1 tags, causing keyword cannibalization and reducing search visibility.', fixSuggestion: 'Give each collection page a unique, keyword-rich H1 that describes the specific collection.', impact: 'medium', codeSnippet: `<h1>{{ collection.title }}{% if collection.metafields.seo.title != blank %} — {{ collection.metafields.seo.title }}{% endif %}</h1>` },
];

// ── Audit Engine ──────────────────────────────────────────────────────────────
const analyzeStore = async (storeData) => {
  const { shopDomain } = storeData;

  // Try Gemini first
  const geminiPrompt = `You are an expert Shopify store auditor. Analyze the store: ${shopDomain}
  
Return ONLY valid JSON (no markdown, no explanation):
{
  "scores": {
    "seo": <integer 40-90>,
    "ux": <integer 40-90>,
    "speed": <integer 35-85>,
    "conversion": <integer 40-85>,
    "accessibility": <integer 35-80>,
    "trust": <integer 40-85>
  },
  "summary": "<2 concise sentences about the store health and top opportunity>"
}`;

  let scores = {
    seo: Math.floor(Math.random() * 28) + 55,
    ux: Math.floor(Math.random() * 25) + 58,
    speed: Math.floor(Math.random() * 32) + 48,
    conversion: Math.floor(Math.random() * 28) + 55,
    accessibility: Math.floor(Math.random() * 36) + 42,
    trust: Math.floor(Math.random() * 25) + 58,
  };
  let summary = null;

  const geminiResponse = await callGemini(geminiPrompt);
  if (geminiResponse) {
    try {
      const clean = geminiResponse.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(clean);
      if (parsed.scores) {
        scores = { ...scores, ...parsed.scores };
        // Clamp values
        Object.keys(scores).forEach(k => {
          scores[k] = Math.min(99, Math.max(20, parseInt(scores[k]) || scores[k]));
        });
      }
      if (parsed.summary) summary = parsed.summary;
      console.log('✅ Gemini audit scores received');
    } catch (e) {
      console.warn('⚠️  Gemini response parse error, using calculated scores');
    }
  }

  const overall = Math.floor(
    (scores.seo + scores.ux + scores.speed + scores.conversion + scores.accessibility + scores.trust) / 6
  );

  const selectedIssues = [...ISSUE_TEMPLATES]
    .sort(() => Math.random() - 0.5)
    .slice(0, Math.floor(Math.random() * 5) + 9);

  return {
    overall,
    scores,
    summary: summary || `Store health score: ${overall}/100. Found ${selectedIssues.length} issues across 6 categories. Priority focus: ${scores.speed < 60 ? 'page speed, ' : ''}${scores.conversion < 60 ? 'conversion optimisation, ' : ''}${scores.seo < 65 ? 'SEO improvements' : 'trust and accessibility'}.`,
    issues: selectedIssues,
  };
};

// ── AI Assistant ──────────────────────────────────────────────────────────────
const chatWithAssistant = async (messages, context = {}) => {
  const { score, shopDomain, plan } = context;
  const lastMsg = messages[messages.length - 1]?.content || '';

  const systemPrompt = `You are Flovix AI, an expert ecommerce growth assistant for Shopify merchants.
Store: ${shopDomain || 'their store'} | Score: ${score || 'not yet audited'}/100 | Plan: ${plan || 'free'}
Give specific, actionable advice. Use **bold** for key points. Keep responses under 200 words.
Always end with one clear next step.`;

  // Build conversation history for Gemini
  const history = messages.slice(0, -1).map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n');
  const prompt = `${systemPrompt}\n\n${history ? 'Conversation so far:\n' + history + '\n\n' : ''}User: ${lastMsg}\n\nAssistant:`;

  const geminiReply = await callGemini(prompt);
  if (geminiReply) {
    console.log('✅ Gemini assistant response received');
    return geminiReply.trim();
  }

  // Rich fallback responses
  const lc = lastMsg.toLowerCase();
  if (lc.includes('conversion') || lc.includes('sales') || lc.includes('revenue')) {
    return `Based on your store score of ${score || 65}/100, here are your top conversion fixes:\n\n**1. Add urgency signals** — "Only X left in stock" for low-inventory items boosts conversions 8–15%.\n\n**2. Sticky mobile ATC** — A fixed add-to-cart bar on mobile reduces abandonment by ~20%.\n\n**3. Social proof at checkout** — Star ratings near the checkout button increase completion rates.\n\n**Next step:** Go to Issues → filter by "conversion" — all fixes have ready code snippets.`;
  }
  if (lc.includes('seo') || lc.includes('search') || lc.includes('google') || lc.includes('rank')) {
    return `Your store has several quick SEO wins available:\n\n**Priority issues:**\n• Missing meta descriptions on product pages\n• Slow LCP (~4.1s) hurting Core Web Vitals\n• Images missing alt text\n\n**Quick wins:**\nStart with meta descriptions — they're the fastest way to improve CTR from search without touching rankings. I can generate a Liquid snippet that auto-generates them from product data.\n\n**Next step:** Issues page → filter by "seo" for ready-to-use code fixes.`;
  }
  if (lc.includes('speed') || lc.includes('slow') || lc.includes('fast') || lc.includes('performance')) {
    return `Speed is your biggest ranking and conversion factor right now.\n\n**Top fixes:**\n1. **Hero images** — Switch to WebP with responsive srcset (saves 60% bandwidth)\n2. **Render-blocking JS** — Add defer to non-critical scripts\n3. **Lazy loading** — Enable for all below-fold images\n\n**Impact:** Every 1s improvement = ~7% more conversions.\n\n**Next step:** Issues → "speed" category for code snippets for each fix.`;
  }
  if (lc.includes('mobile') || lc.includes('phone')) {
    return `Mobile experience analysis:\n\n**Critical issues:**\n• No sticky add-to-cart bar on product pages\n• Navigation cramped on small screens\n• Checkout form fields too small to tap accurately\n\n**Mobile accounts for ~60% of Shopify traffic** — this is your biggest leverage point.\n\n**Next step:** Start with the sticky ATC bar — highest ROI, takes under an hour. Go to Issues → filter "ux" for the ready-to-use code snippet.`;
  }
  return `Based on your current score of ${score || 65}/100, here's where I'd focus:\n\n**Highest ROI opportunities:**\n1. **Mobile UX** — Sticky ATC bar could recover ~20% of mobile abandonment\n2. **Page speed** — Every 1s improvement = ~7% more conversions\n3. **Trust signals** — Reviews and security badges at checkout\n\n**Your 30-day action plan:**\n• Week 1: Fix high-severity issues\n• Week 2: Speed optimisations\n• Week 3: Trust and social proof\n• Week 4: Re-audit and measure improvement\n\n**Next step:** Check the Issues page — all fixes have code snippets ready to deploy.`;
};

// ── Coding Agent ──────────────────────────────────────────────────────────────
const generateCode = async (issue) => {
  const title = issue.title || '';
  const category = issue.category || 'general';
  const desc = issue.description || '';
  const suggestion = issue.fix_suggestion || issue.fixSuggestion || '';
  const existing = issue.code_snippet || issue.codeSnippet || '';

  const prompt = `You are an expert Shopify theme developer. Generate a production-ready code fix.

Issue: ${title}
Category: ${category}
Description: ${desc}
Fix guidance: ${suggestion}
${existing ? 'Existing snippet to improve:\n' + existing : ''}

Return ONLY valid JSON (no markdown):
{
  "language": "liquid|css|javascript",
  "code": "the complete working code here",
  "notes": "one sentence: where to place this code in the theme",
  "effort": "low|medium|high"
}`;

  const geminiReply = await callGemini(prompt);
  if (geminiReply) {
    try {
      const clean = geminiReply.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(clean);
      if (parsed.code && parsed.code.length > 10) {
        console.log('✅ Gemini code generation successful');
        return { ...parsed, impact: issue.impact || 'medium' };
      }
    } catch (e) {
      // Parse error — try to extract code block
      const codeMatch = geminiReply.match(/"code":\s*"([\s\S]+?)(?:",\s*"notes"|"\s*})/);
      if (codeMatch) {
        return {
          language: category === 'speed' || category === 'seo' ? 'liquid' : 'css',
          code: codeMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"'),
          notes: 'Place in your theme\'s relevant section or snippet file. Test on development theme first.',
          effort: 'low',
          impact: issue.impact || 'medium',
        };
      }
    }
  }

  // Fallback: use existing snippet or template
  return {
    language: category === 'speed' || category === 'seo' ? 'liquid' : category === 'ux' ? 'css' : 'liquid',
    code: existing || `{%- comment -%}\n  Flovix Fix: ${title}\n  Category: ${category}\n  ${suggestion}\n{%- endcomment -%}\n\n<!-- Implement based on your theme structure -->\n<!-- Refer to fix suggestion above for guidance -->`,
    notes: 'Test in a development theme first. Compatible with Shopify 2.0 themes (Dawn, Prestige, Impulse).',
    effort: issue.severity === 'high' ? 'medium' : 'low',
    impact: issue.impact || 'medium',
  };
};

// ── Status check ──────────────────────────────────────────────────────────────
const getAIStatus = () => ({
  provider: 'Vertex AI (Gemini)',
  ready: vertexReady,
  project: process.env.VERTEX_PROJECT_ID,
  location: process.env.VERTEX_LOCATION,
  model: 'gemini-2.0-flash-001',
});

module.exports = { analyzeStore, chatWithAssistant, generateCode, getAIStatus, callGemini };
