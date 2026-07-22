import Script from "next/script";

// Runs before hydration to avoid a flash of the wrong theme. Reads a
// previously saved preference, otherwise defers to the OS preference.
const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem("leadflow-theme");
    var isDark = stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", isDark);
  } catch (e) {}
})();
`;

export function ThemeScript() {
  // next/script with beforeInteractive is the framework-supported way to
  // run a script ahead of hydration - a raw <script> tag here triggers a
  // "scripts are never executed when rendering on the client" warning on
  // routes rendered outside the normal SSR path (e.g. the default
  // not-found boundary).
  //
  // The lint rule below still assumes the Pages Router's pages/_document.js;
  // Next's own App Router docs place beforeInteractive scripts directly in
  // the root layout, exactly as done here:
  // https://nextjs.org/docs/app/api-reference/components/script#beforeinteractive
  return (
    // eslint-disable-next-line @next/next/no-before-interactive-script-outside-document
    <Script
      id="theme-init"
      strategy="beforeInteractive"
      dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
    />
  );
}
