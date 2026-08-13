/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    fontFamily: {
      sans: [
        "ui-sans-serif",
        "-apple-system",
        "Segoe UI",
        "Helvetica",
        "sans-serif",
      ],
      mono: ["ui-monospace", "SF Mono", "Menlo", "monospace"],
    },
    fontWeight: {
      normal: "400",
      medium: "500",
    },
    extend: {
      colors: {
        main: "#212121",
        sidebar: "#181818",
        elevated: "#303030",
        hover: "#2F2F2F",
        line: "#303030",
        primary: "#ECECEC",
        secondary: "#B4B4B4",
        muted: "#8F8F8F",
        accent: "#D97757",
        btn: "#FFFFFF",
        "btn-text": "#0D0D0D",
      },
      borderRadius: {
        card: "8px",
        btn: "6px",
        composer: "26px",
      },
      maxWidth: {
        column: "768px",
      },
      width: {
        sidebar: "260px",
      },
      height: {
        nav: "36px",
      },
    },
  },
  plugins: [],
};
