import { test } from "node:test";
import assert from "node:assert/strict";
import {
  themePresets,
  resolveVisualTheme,
  storedThemeSchema,
  selectPreset,
  resolveVariant,
  contrastRatio,
  presetNames,
  presetGroups,
  presetCatalog,
  paletteKeys,
  effectivePalette,
  paletteContrast,
} from "../src/types/visual";
import { resolveConfiguration } from "../src/lib/config";
import { themeVariables } from "../src/types/restaurant";
import { resolveBlocks } from "../src/lib/blocks";
import { preparePresentation } from "../src/lib/content";
import { demoContent } from "../example/demo";
test("three presets resolve independently, permit overrides, and keep legacy defaults", () => {
  for (const preset of ["elegant", "modern", "casual"] as const) {
    const resolved = resolveVisualTheme({ preset, accent: "#123456" });
    assert.equal(resolved.preset, preset);
    assert.equal(resolved.accent, "#123456");
    assert.equal(resolved.hero, themePresets[preset].hero);
    assert.ok(contrastRatio(resolved.paper, resolved.ink) >= 4.5);
    const config = resolveConfiguration({
      contractVersion: 1,
      restaurantKey: "test",
      site: { url: "https://test.example" },
      sanity: {},
      theme: { preset },
    });
    assert.equal(config.theme.hero, themePresets[preset].hero);
    assert.equal(config.theme.paper, themePresets[preset].paper);
  }
  const legacy = resolveVisualTheme(
    {},
    { name: "legacy", paper: "#ece8df", ink: "#252d27", accent: "#95462f" },
  );
  assert.equal(legacy.preset, undefined);
  assert.equal(legacy.paper, "#ece8df");
  assert.equal(legacy.header, "editorial");
  assert.deepEqual(storedThemeSchema.parse({ preset: "modern" }), {
    preset: "modern",
  });
});
test("preset replacement preserves unmanaged metadata; invalid CSS and backend options fail closed", () => {
  assert.deepEqual(
    selectPreset(
      {
        _type: "restaurantTheme",
        paper: "#123456",
        hero: "cover",
        future: "keep",
      },
      "modern",
    ),
    { _type: "restaurantTheme", future: "keep", preset: "modern" },
  );
  for (const input of [
    { paper: "red;display:none" },
    { contentMax: 99999 },
    { font: "url(https://attacker.test)" },
    { preset: "unknown" },
    { header: "arbitrary" },
  ])
    assert.equal(storedThemeSchema.safeParse(input).success, false);
  assert.equal(resolveVariant("hero", "unknown"), "editorial");
  assert.equal(resolveVisualTheme({ hero: "unknown" }).hero, "editorial");
});
test("block visibility and ordering preserve original data; unsupported variants use safe presentation", () => {
  const blocks = [
    { _type: "hero", title: "First", _key: "a", variant: "unknown" },
    { _type: "notice", text: "Hidden", _key: "b", enabled: false },
    { _type: "divider", _key: "c" },
  ];
  const before = JSON.stringify(blocks);
  const resolved = resolveBlocks(blocks);
  assert.deepEqual(
    resolved.map((b) => b._key),
    ["a", "c"],
  );
  assert.equal(resolved[0].variant, "editorial");
  assert.equal(JSON.stringify(blocks), before);
});
test("CMS theme and section flags survive adaptation without converting historical pages", () => {
  const config = resolveConfiguration({
    contractVersion: 1,
    restaurantKey: "test",
    site: { url: "https://test.example" },
    sanity: {},
    theme: { paper: "#f7f7f5" },
  });
  const raw = {
    ...demoContent,
    settings: { ...demoContent.settings, theme: { preset: "casual" } },
  };
  const content = preparePresentation(
    {
      ...demoContent,
      pages: [
        {
          ...demoContent.pages[0],
          blocks: [],
          composition: { sections: { featured: false } },
        },
      ],
    },
    config,
    raw,
  );
  assert.equal(content.settings.theme.menu, "grid");
  assert.equal(content.pages[0].composition?.sections?.featured, false);
  assert.deepEqual(content.pages[0].blocks, []);
});

test('semantics use sparse CMS overrides without invalidating the rest of the theme', () => {
  for (const preset of presetNames) {
    const inherited = resolveVisualTheme({ preset });
    const theme = resolveVisualTheme({
      preset,
      paper: 'invalid',
      colors: { accent: '#884488', buttonText: '', footerBackground: 'bad' },
    });
    assert.equal(theme.paper, inherited.paper);
    assert.deepEqual(theme.colors, { accent: '#884488' });
    assert.equal(effectivePalette(theme).accent, '#884488');
    assert.equal(effectivePalette(theme).text, inherited.ink);
    assert.match(themeVariables(theme), /--color-accent:#884488;/);
    const footer = /--color-footer-background:[^;]+/.exec(themeVariables(theme))?.[0];
    assert.equal(footer, /--color-footer-background:[^;]+/.exec(themeVariables(inherited))?.[0]);
    assert.equal(effectivePalette(theme).footerBackground, effectivePalette(inherited).footerBackground);
    assert.deepEqual(effectivePalette(resolveVisualTheme({ preset, colors: {} })), effectivePalette(inherited));
  }
});

test('a complete palette validates both text and control thresholds and offers safe suggestions', () => {
  const full = Object.fromEntries(paletteKeys.map((key) => [key, '#777777']));
  const theme = resolveVisualTheme({ preset: 'modern', colors: full });
  assert.equal(Object.keys(theme.colors ?? {}).length, paletteKeys.length);
  const warnings = paletteContrast(theme);
  assert.ok(warnings.some((warning) => warning.minimum === 4.5 && warning.ratio === 1));
  assert.ok(warnings.some((warning) => warning.minimum === 3 && warning.ratio === 1));
  assert.ok(warnings.every((warning) => warning.candidates.length));
  assert.doesNotMatch(themeVariables(resolveVisualTheme({ colors: { accent: '#fff;display:none' } })), /display:none/);
});

test('independent surface and button overrides leave other roles at preset values', () => {
  const base = effectivePalette(resolveVisualTheme({ preset: 'elegant' }));
  const withOverrides = effectivePalette(resolveVisualTheme({
    preset: 'elegant',
    colors: { primary: '#556677', text: '#102030', buttonText: '#112233' },
  }));
  assert.equal(withOverrides.primary, '#556677');
  assert.equal(withOverrides.text, '#102030');
  assert.equal(withOverrides.buttonText, '#112233');
  assert.equal(withOverrides.footerBackground, base.footerBackground);
  assert.equal(withOverrides.buttonBackground, base.buttonBackground);
  assert.equal(withOverrides.buttonHoverText, base.buttonHoverText);
});

test("nine designs form a single catalog and have complete, compatible palettes", () => {
  assert.deepEqual(presetGroups.map((group) => Object.values(presetCatalog).filter((entry) => entry.group === group).length), [2, 2, 2, 3]);
  const palettes = new Set<string>();
  for (const preset of presetNames) {
    const theme = resolveVisualTheme({ preset });
    const base = effectivePalette(theme);
    assert.deepEqual(Object.keys(base).sort(), [...paletteKeys].sort());
    assert.ok(contrastRatio(base.text, base.background) >= 4.5, preset);
    assert.ok(contrastRatio(base.navigationText, base.headerBackground) >= 4.5, preset);
    assert.ok(contrastRatio(base.footerText, base.footerBackground) >= 4.5, preset);
    palettes.add(JSON.stringify(base));
    const override = resolveVisualTheme({ preset, colors: { accent: "#19352D" } });
    assert.equal(effectivePalette(override).accent, "#19352D");
    assert.equal(effectivePalette(override).headerBackground, base.headerBackground);
  }
  assert.equal(palettes.size, 9);
});
