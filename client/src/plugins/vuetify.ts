import "@mdi/font/css/materialdesignicons.css"
import "vuetify/styles"
import { createVuetify } from "vuetify"
import { aliases, mdi } from "vuetify/iconsets/mdi"

// Colours from the RCAF Centennial Branding Guide (2023):
// Royal blue #003080, red #D2291C, cosmic black #00132A, white,
// true blue #1F486D, maritime blue #0E253D, pearl grey #D9DBDD.
const light = {
  dark: false,
  colors: {
    background: "#D9DBDD",
    surface: "#FFFFFF",
    primary: "#003080",
    secondary: "#1F486D",
    info: "#1F486D",
    success: "#1E6B45",
    warning: "#8A5A12",
    error: "#D2291C",
    "on-background": "#00132A",
    "on-surface": "#00132A",
    "on-primary": "#FFFFFF",
    "on-secondary": "#FFFFFF",
    "on-error": "#FFFFFF",
  },
}

const dark = {
  dark: true,
  colors: {
    background: "#00132A",
    surface: "#0E253D",
    primary: "#8EAFEE",
    secondary: "#A9C4DC",
    info: "#A9C4DC",
    success: "#7DCEA0",
    warning: "#E6B15A",
    error: "#F0A29A",
    "on-background": "#FFFFFF",
    "on-surface": "#FFFFFF",
    "on-primary": "#00132A",
    "on-secondary": "#00132A",
    "on-error": "#00132A",
  },
}

export const vuetify = createVuetify({
  icons: {
    defaultSet: "mdi",
    aliases,
    sets: { mdi },
  },
  theme: {
    defaultTheme: "light",
    themes: { light, dark },
  },
  defaults: {
    VCard: { rounded: "lg" },
    VTextField: { variant: "outlined", density: "comfortable", hideDetails: "auto" },
    VSelect: { variant: "outlined", density: "comfortable", hideDetails: "auto" },
    VTextarea: { variant: "outlined", density: "comfortable", hideDetails: "auto" },
    VBtn: { variant: "flat" },
  },
})
