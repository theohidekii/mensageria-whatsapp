import type { MetadataRoute } from "next";

// Permite "Adicionar à tela inicial" no celular
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Mensageria",
        short_name: "Mensageria",
        start_url: "/dashboard",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#00a05a",
        icons: [{ src: "/icon", sizes: "32x32", type: "image/png" }],
    };
}
