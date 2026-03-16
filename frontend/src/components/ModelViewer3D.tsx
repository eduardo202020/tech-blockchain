"use client";
// Componente para mostrar un modelo glTF usando <model-viewer>
// Asegúrate de tener el archivo /public/scene.gltf
import React, { useEffect } from "react";

export default function ModelViewer3D() {
    useEffect(() => {
        if (!window.customElements.get("model-viewer")) {
            const script = document.createElement("script");
            script.type = "module";
            script.src = "https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js";
            document.head.appendChild(script);
        }
    }, []);

    return (
        React.createElement('model-viewer', {
            src: "/scene.gltf",
            alt: "Ethereum 3D Logo",
            'camera-controls': true,
            'auto-rotate': true,
            'interaction-prompt': "none",
            style: { width: "100%", height: "350px", background: "transparent" },
            exposure: "1.1",
            'shadow-intensity': "0.",
            ar: true,
            'ar-modes': "webxr scene-viewer quick-look"
        })
    );
}
