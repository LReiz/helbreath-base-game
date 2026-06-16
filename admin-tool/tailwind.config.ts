import type { Config } from 'tailwindcss'

export default {
    content: [
        './index.html',
        './src/**/*.{vue,js,ts,jsx,tsx}',
    ],
    theme: {
        extend: {
            colors: {
                'bg-primary': '#0d0d14',
                'bg-secondary': '#15151f',
                'bg-tertiary': '#252536',
                'bg-panel': '#1a1a27',
                'bg-hover': '#252536',
                'bg-active': '#2d2d42',
                'border': '#2a2a3d',
                'text-primary': '#e4e4eb',
                'text-secondary': '#9191a8',
                'text-dim': '#5c5c72',
                'accent': '#6366f1',
                'accent-hover': '#818cf8',
                'success': '#22c55e',
                'warning': '#f59e0b',
                'error': '#ef4444',
                'chat-local': '#e4e4eb',
                'chat-shout': '#f59e0b',
                'chat-whisper': '#c084fc',
                'chat-guild': '#22c55e',
                'chat-party': '#38bdf8',
                'chat-gm': '#22d3ee',
                'chat-trade': '#fb923c',
                'chat-global': '#f87171',
                'chat-emote': '#a78bfa',
                'chat-faction': '#34d399',
            },
            fontFamily: {
                mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
            },
        },
    },
    plugins: [],
} satisfies Config
