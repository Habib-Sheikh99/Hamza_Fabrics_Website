-- =============================================================================
-- Hamza Fabrics - 0005 OPTIONAL sample catalogue (the 8 placeholder products
-- that shipped with the original static website).
--
-- IMPORTANT
--  * Products are inserted as DRAFT with NO price and ZERO stock. No prices or
--    stock figures are invented. Open /admin/products, enter the real retail
--    price per suit, wholesale terms and stock, then publish each product.
--  * Safe to skip if you want to start with an empty catalogue.
--  * Safe to re-run: existing slugs/SKUs are left untouched.
-- =============================================================================

insert into public.categories (name, slug, description, image_path, sort_order) values
  ('Cotton',      'cotton',    'Breathable, dependable cotton fabrics for everyday garments.', '/images/categories/cotton.svg', 1),
  ('Lawn',        'lawn',      'Light, airy lawn with a fine hand and a delicate finish.',     '/images/categories/lawn.svg', 2),
  ('Wash & Wear', 'wash-wear', 'Easy-care fabrics that keep their shape through the day.',     '/images/categories/wash-wear.svg', 3),
  ('Linen',       'linen',     'Naturally textured fabrics with a relaxed, breathable feel.',  '/images/categories/linen.svg', 4),
  ('Cambric',     'cambric',   'Fine, smooth cambric with a crisp, tightly woven surface.',    '/images/categories/cambric.svg', 5)
on conflict (slug) do nothing;

do $seed$
declare
  palette jsonb := '{
    "black": {"name": "Black", "hex": "#1F1F1F"},
    "ivory": {"name": "Ivory", "hex": "#F4EFE4"},
    "oat":   {"name": "Oat",   "hex": "#D9CDB8"},
    "sage":  {"name": "Sage",  "hex": "#A9B8A3"},
    "navy":  {"name": "Navy",  "hex": "#28344F"},
    "blush": {"name": "Blush", "hex": "#E6C9C3"},
    "olive": {"name": "Olive", "hex": "#7D8365"},
    "stone": {"name": "Stone", "hex": "#A8A39A"},
    "sand":  {"name": "Sand",  "hex": "#CDB892"},
    "clay":  {"name": "Clay",  "hex": "#B07A62"}
  }'::jsonb;
  items jsonb := '[
    {"sku":"FAB-001","name":"Premium Plain Cotton","slug":"premium-plain-cotton","category":"cotton","gender":"unisex","fabric":"Plain Cotton","featured":true,
     "description":"A smooth, dependable plain cotton with a soft hand and a clean finish. A versatile everyday base for shirts, kurtas and a wide range of garments.",
     "tones":["black","ivory","navy"],
     "specs":[["Fabric Type","Plain Cotton"],["Composition","Cotton"],["Weave","Plain"],["Hand Feel","Soft and smooth"],["Suitable For","Shirts, kurtas, everyday wear"]]},
    {"sku":"FAB-002","name":"Soft Wash & Wear","slug":"soft-wash-and-wear","category":"wash-wear","gender":"men","fabric":"Wash & Wear","featured":true,
     "description":"A practical, easy-care fabric with a smooth, lightly structured drape. Well suited to shirts and trousers that need to look composed through a long day.",
     "tones":["navy","stone","olive","sand"],
     "specs":[["Fabric Type","Wash & Wear"],["Weave","Plain"],["Hand Feel","Smooth with light body"],["Suitable For","Shirts, trousers, uniforms"],["Care","Easy care"]]},
    {"sku":"FAB-003","name":"Fine Cotton Lawn","slug":"fine-cotton-lawn","category":"lawn","gender":"women","fabric":"Cotton Lawn","featured":true,
     "description":"A light, airy lawn with a delicate hand and a fine finish. Chosen for flowing, breathable garments in soft seasonal shades.",
     "tones":["blush","sage","ivory","clay"],
     "specs":[["Fabric Type","Cotton Lawn"],["Composition","Cotton"],["Weave","Plain, fine count"],["Hand Feel","Light and airy"],["Suitable For","Dresses, suits, scarves"]]},
    {"sku":"FAB-004","name":"Natural Linen Blend","slug":"natural-linen-blend","category":"linen","gender":"unisex","fabric":"Linen Blend","featured":true,
     "description":"A textured, linen-style fabric with a relaxed, natural character. It gains softness with wear and suits easy, breathable silhouettes.",
     "tones":["oat","sand","olive","stone"],
     "specs":[["Fabric Type","Linen Blend"],["Weave","Plain, slub texture"],["Hand Feel","Textured and breathable"],["Suitable For","Shirts, dresses, casual wear"],["Care","Refer to care label"]]},
    {"sku":"FAB-005","name":"Classic Cambric","slug":"classic-cambric","category":"cambric","gender":"women","fabric":"Cambric","featured":false,
     "description":"A fine, tightly woven cambric with a crisp, smooth surface. Suited to light shirting, linings and delicate garments.",
     "tones":["ivory","blush","sage"],
     "specs":[["Fabric Type","Cambric"],["Weave","Plain, tight"],["Hand Feel","Crisp and smooth"],["Suitable For","Light shirting, linings, blouses"]]},
    {"sku":"FAB-006","name":"Everyday Cotton Twill","slug":"everyday-cotton-twill","category":"cotton","gender":"men","fabric":"Cotton Twill","featured":false,
     "description":"A sturdy twill with a subtle diagonal weave and dependable body, suited to trousers, jackets and work-ready garments.",
     "tones":["navy","stone","olive"],
     "specs":[["Fabric Type","Cotton Twill"],["Composition","Cotton"],["Weave","Twill"],["Hand Feel","Sturdy with good body"],["Suitable For","Trousers, jackets, workwear"]]},
    {"sku":"FAB-007","name":"Crisp Linen Shirting","slug":"crisp-linen-shirting","category":"linen","gender":"men","fabric":"Linen Shirting","featured":false,
     "description":"A lighter linen-style shirting with a clean, crisp look. A natural choice for warm-weather shirts and relaxed formal wear.",
     "tones":["ivory","sand","sage"],
     "specs":[["Fabric Type","Linen Shirting"],["Weave","Plain"],["Hand Feel","Crisp and breathable"],["Suitable For","Shirts, summer wear"]]},
    {"sku":"FAB-008","name":"Soft Pastel Lawn","slug":"soft-pastel-lawn","category":"lawn","gender":"women","fabric":"Cotton Lawn","featured":false,
     "description":"A gentle lawn in muted pastel tones, light to wear and easy to work with. A dependable choice for seasonal womenswear.",
     "tones":["blush","oat","sage","ivory"],
     "specs":[["Fabric Type","Cotton Lawn"],["Composition","Cotton"],["Weave","Plain, fine count"],["Hand Feel","Soft and light"],["Suitable For","Dresses, suits, dupattas"]]}
  ]'::jsonb;
  it jsonb;
  tone text;
  pid uuid;
  vid uuid;
  idx int;
begin
  for it in select * from jsonb_array_elements(items)
  loop
    insert into public.products (
      sku, name, slug, description, category_id, gender, fabric_type,
      specifications, status, featured
    )
    values (
      it ->> 'sku', it ->> 'name', it ->> 'slug', it ->> 'description',
      (select id from public.categories where slug = it ->> 'category'),
      (it ->> 'gender')::public.product_gender, it ->> 'fabric',
      (select jsonb_agg(jsonb_build_object('label', s ->> 0, 'value', s ->> 1))
         from jsonb_array_elements(it -> 'specs') s),
      'draft', (it ->> 'featured')::boolean
    )
    on conflict do nothing
    returning id into pid;

    -- Product already existed: skip its variants/images.
    continue when pid is null;

    idx := 0;
    for tone in select jsonb_array_elements_text(it -> 'tones')
    loop
      insert into public.product_variants (product_id, color_name, color_hex, stock_suits, sort_order)
      values (pid, palette -> tone ->> 'name', palette -> tone ->> 'hex', 0, idx)
      returning id into vid;

      insert into public.product_images (product_id, variant_id, path, alt, sort_order)
      values (pid, vid, '/images/products/swatch-' || tone || '.svg',
              (it ->> 'name') || ' in ' || (palette -> tone ->> 'name'), idx);
      idx := idx + 1;
    end loop;
  end loop;
end;
$seed$;
