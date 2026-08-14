// The brand's core atmosphere: deep black with soft violet light that reads
// as if it's coming from behind the interface, concentrated near the top and
// fading to near-total black lower down. Rendered ONCE at the root layout -
// never per-screen - so every page shares the same atmosphere without any
// individual component needing to know about it (see app/layout.tsx).
//
// Deliberately restrained, per the brand brief:
//   - low opacity, heavily blurred - never a flat purple wash
//   - static by default; a very slow drift only for users who haven't asked
//     for reduced motion (`.animate-ambient-drift`, gated in globals.css)
//   - fixed + -z-10 + pointer-events-none: sits behind ALL real content,
//     never intercepts clicks/taps, never affects layout
//   - smaller/lower-opacity on narrow viewports so mobile text stays the
//     clear focus (see the sm: breakpoints below)
//
// This is the ONLY global glow in the app. Individual "important" surfaces
// get their own restrained glow via the --shadow-glow-* tokens where it
// actually matters (later phases) - not by duplicating this component.
export function AmbientGlow() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Primary glow - large, soft, top-center, the main "light source" */}
      <div
        className="animate-ambient-drift absolute left-1/2 top-[-25%] h-[50vh] w-[85vw] max-w-[820px] -translate-x-1/2 rounded-full opacity-[0.22] blur-[90px] sm:h-[65vh] sm:opacity-30 sm:blur-[120px]"
        style={{
          background: 'radial-gradient(closest-side, var(--accent-highlight), var(--accent) 45%, transparent 72%)'
        }}
      />
      {/* Secondary glow - smaller, brighter purple, offset - avoids a single
          flat blob and gives the atmosphere some depth */}
      <div
        className="absolute right-[-15%] top-[6%] hidden h-[38vh] w-[42vw] max-w-[460px] rounded-full opacity-[0.14] blur-[110px] sm:block"
        style={{
          background: 'radial-gradient(closest-side, var(--accent-secondary), transparent 70%)'
        }}
      />
    </div>
  )
}
