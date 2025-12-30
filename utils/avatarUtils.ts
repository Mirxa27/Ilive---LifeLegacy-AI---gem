
import { AvatarConfig, PersonalityProfile } from '../types';

export const AVATAR_STYLES = [
  { id: 'minimalist', label: 'Minimalist' },
  { id: 'cartoon', label: 'Cartoon' },
  { id: 'abstract', label: 'Abstract' },
  { id: 'silhouette', label: 'Silhouette' },
] as const;

export const AVATAR_COLORS = [
  '#0ea5e9', // Brand Blue
  '#ef4444', // Red
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#64748b', // Slate
  '#d4af37', // Legacy Gold
];

/**
 * Deterministically generates an avatar configuration based on a user's personality profile.
 */
export const getAutoAvatarConfig = (p: PersonalityProfile): AvatarConfig => {
    const text = (p.archetype + (p.traits?.join('') || '')).toLowerCase();
    
    if (text.includes('sage') || text.includes('wisdom')) return { style: 'minimalist', color: '#64748b' }; 
    if (text.includes('guardian') || text.includes('protect')) return { style: 'silhouette', color: '#0ea5e9' };
    if (text.includes('visionary') || text.includes('future')) return { style: 'abstract', color: '#8b5cf6' };
    if (text.includes('heart') || text.includes('love')) return { style: 'silhouette', color: '#ec4899' };
    if (text.includes('creator') || text.includes('art')) return { style: 'abstract', color: '#f59e0b' };
    if (text.includes('adventurer')) return { style: 'cartoon', color: '#10b981' };
    
    return { style: 'minimalist', color: '#d4af37' };
};

/**
 * Generates a base64 encoded SVG string for a given avatar configuration.
 */
export const generateAvatarSvg = (config: AvatarConfig): string => {
    const { style, color } = config;
    let svgContent = '';

    switch (style) {
      case 'minimalist':
        svgContent = `
          <rect width="100" height="100" fill="${color}" />
          <path d="M50 85 C30 85 15 100 15 100 H85 C85 100 70 85 50 85 Z" fill="white" fill-opacity="0.8" />
          <circle cx="50" cy="50" r="22" fill="white" />
          <circle cx="43" cy="48" r="2.5" fill="${color}" />
          <circle cx="57" cy="48" r="2.5" fill="${color}" />
          <path d="M45 58 Q50 62 55 58" stroke="${color}" stroke-width="2" fill="none" stroke-linecap="round" />
        `;
        break;
      case 'cartoon':
        const strokeColor = '#1e293b'; 
        svgContent = `
          <rect width="100" height="100" fill="${color}" />
          <rect x="25" y="30" width="50" height="50" rx="16" fill="#f8fafc" stroke="${strokeColor}" stroke-width="3" />
          <circle cx="40" cy="50" r="4" fill="${strokeColor}" />
          <circle cx="60" cy="50" r="4" fill="${strokeColor}" />
          <circle cx="40" cy="50" r="9" fill="none" stroke="${strokeColor}" stroke-width="2" />
          <circle cx="60" cy="50" r="9" fill="none" stroke="${strokeColor}" stroke-width="2" />
          <line x1="49" y1="50" x2="51" y2="50" stroke="${strokeColor}" stroke-width="2" />
          <path d="M42 65 Q50 72 58 65" fill="none" stroke="${strokeColor}" stroke-width="3" stroke-linecap="round" />
        `;
        break;
      case 'abstract':
        svgContent = `
          <rect width="100" height="100" fill="${color}" />
          <circle cx="20" cy="20" r="60" fill="white" fill-opacity="0.1" />
          <rect x="40" y="0" width="60" height="100" fill="white" fill-opacity="0.05" />
          <circle cx="80" cy="80" r="30" fill="white" fill-opacity="0.2" />
          <path d="M0 100 L100 0" stroke="white" stroke-width="1.5" stroke-opacity="0.3" />
          <rect x="35" y="35" width="30" height="30" transform="rotate(45 50 50)" stroke="white" stroke-width="2" fill="none" opacity="0.4"/>
        `;
        break;
      case 'silhouette':
        svgContent = `
          <rect width="100" height="100" fill="${color}" />
          <path d="M50 32 C38 32 28 42 28 54 C28 66 38 76 50 76 C62 76 72 66 72 54 C72 42 62 32 50 32 Z M50 82 C30 82 15 92 15 102 L85 102 C85 92 70 82 50 82 Z" fill="white" fill-opacity="0.9" />
        `;
        break;
    }
    const svg = `<svg width="100" height="100" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${svgContent}</svg>`;
    return `data:image/svg+xml;base64,${btoa(svg)}`;
};
