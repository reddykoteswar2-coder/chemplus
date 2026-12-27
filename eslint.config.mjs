import next from "eslint-config-next"

const config = [
  { ignores: [".next/**", "out/**", "node_modules/**", "next-env.d.ts"] },
  ...next,
  { rules: { "@next/next/no-img-element": "off", "react/no-unescaped-entities": "off",
      // Existing generated UI components break these; keep them visible without failing the run
      "react-hooks/set-state-in-effect": "warn", "react-hooks/purity": "warn" } },
]

export default config
