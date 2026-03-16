// Declaraciones globales de tipos para el proyecto
import React from 'react';

declare global {
    namespace JSX {
        interface IntrinsicElements {
            'model-viewer': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & {
                src?: string;
                alt?: string;
                'camera-controls'?: boolean | string;
                'auto-rotate'?: boolean | string;
                'interaction-prompt'?: string;
                style?: React.CSSProperties;
                exposure?: string | number;
                'shadow-intensity'?: string | number;
                ar?: boolean | string;
                'ar-modes'?: string;
            };
        }
    }
}

export { };