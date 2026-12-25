import { theme as antdTheme } from 'antd';
import type { ThemeConfig } from 'antd';

/**
 * 好逑 · 内容管理后台 主题 token（realtimecolors 色板）
 * 背景 #06110C · 文字 #F1FAF5 · 主色 #40C582 · 辅助 #91E0B8 · 强调 #68D9A0
 *
 * 对比度约束：
 * - 主色 #40C582 在浅底对比仅 2.07:1，浅色主题只作实心块 / 按钮底，按钮文字用 #06110C（8.71:1）；
 * - 浅色主题的文字级主色统一使用加深值 #176B42（对 #F1FAF5 为 6.13:1）；
 * - 警示语义改用琥珀棕（浅 #B07A16 / 深 #D9A441），色板中不再保留橙色；
 * - 错误语义保留克制的红（浅 #C7362B / 深 #E0564A 系）。
 */
export type ThemeMode = 'light' | 'dark';

/** 全站字体栈：本地内嵌 Inter 优先，中文回退 PingFang SC */
export const fontFamily =
  "'Inter Variable', 'Inter', -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Helvetica Neue', 'Microsoft YaHei', system-ui, sans-serif";

export const palette = {
  light: {
    brand: '#40c582',
    brandDeep: '#17703f',
    brandSoft: 'rgba(27, 122, 76, 0.10)',
    brandText: '#176b42',
    onBrand: '#06110c',
    aux: '#91e0b8',
    accent: '#68d9a0',
    accentText: '#14603b',
    accentSoft: 'rgba(104, 217, 160, 0.18)',
    lineWhite: '#f1faf5',
    warn: '#b07a16',
    warnSoft: 'rgba(176, 122, 22, 0.12)',
    warnText: '#8a5e10',
    red: '#c7362b',
    redSoft: 'rgba(199, 54, 43, 0.10)',
    redText: '#b02a20',
    tagSoft: '#e4f0e9',
    tagLine: '#c9dfd2',
    tagText: '#176b42',
    bg: '#f1faf5',
    bgElev: '#ffffff',
    bgSoft: '#e4f0e9',
    text: '#06110c',
    textSoft: '#33513f',
    textMute: '#4a6757',
    border: '#d3e5da',
    borderStrong: '#bcd4c7',
    success: '#176b42',
    sideBg: '#0b1a13',
    sideText: '#f1faf5',
    sideSoft: '#a9c7b6',
    sideDim: '#8faf9e',
    sideAccent: '#91e0b8',
    sideHover: 'rgba(241, 250, 245, 0.06)',
    sideActiveBg: 'rgba(64, 197, 130, 0.16)',
    sideActiveBar: '#68d9a0',
    sideActiveText: '#f1faf5',
    sideLine: 'rgba(241, 250, 245, 0.10)',
    shadow: '0 1px 2px rgba(6, 17, 12, 0.05), 0 14px 34px rgba(6, 17, 12, 0.08)',
  },
  dark: {
    brand: '#40c582',
    brandDeep: '#34a86d',
    brandSoft: 'rgba(64, 197, 130, 0.16)',
    brandText: '#40c582',
    onBrand: '#06110c',
    aux: '#91e0b8',
    accent: '#68d9a0',
    accentText: '#68d9a0',
    accentSoft: 'rgba(104, 217, 160, 0.16)',
    lineWhite: '#f1faf5',
    warn: '#d9a441',
    warnSoft: 'rgba(217, 164, 65, 0.16)',
    warnText: '#e0b25c',
    red: '#f0766a',
    redSoft: 'rgba(240, 118, 106, 0.16)',
    redText: '#f5a4a0',
    tagSoft: '#17301f',
    tagLine: '#24422f',
    tagText: '#91e0b8',
    bg: '#06110c',
    bgElev: '#0c1a13',
    bgSoft: '#12241a',
    text: '#f1faf5',
    textSoft: '#a9c7b6',
    textMute: '#8faf9e',
    border: '#1c3327',
    borderStrong: '#2a4a38',
    success: '#4fd08e',
    sideBg: '#081310',
    sideText: '#f1faf5',
    sideSoft: '#a9c7b6',
    sideDim: '#8faf9e',
    sideAccent: '#91e0b8',
    sideHover: 'rgba(241, 250, 245, 0.05)',
    sideActiveBg: 'rgba(64, 197, 130, 0.18)',
    sideActiveBar: '#68d9a0',
    sideActiveText: '#f1faf5',
    sideLine: 'rgba(241, 250, 245, 0.08)',
    shadow: '0 1px 2px rgba(0, 0, 0, 0.40), 0 16px 38px rgba(0, 0, 0, 0.36)',
  },
} as const;

export function buildTheme(mode: ThemeMode): ThemeConfig {
  const c = palette[mode];
  return {
    algorithm: mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      fontFamily,
      fontSize: 14,
      colorPrimary: c.brand,
      colorInfo: c.accent,
      colorSuccess: c.success,
      colorWarning: c.warn,
      colorError: c.red,
      colorLink: c.brandText,
      colorLinkHover: c.accentText,
      colorText: c.text,
      colorTextSecondary: c.textSoft,
      colorTextTertiary: c.textMute,
      colorTextDescription: c.textMute,
      colorTextLightSolid: c.onBrand,
      colorBgLayout: c.bg,
      colorBgContainer: c.bgElev,
      colorBgElevated: c.bgElev,
      colorBgSpotlight: c.sideBg,
      colorBorder: c.borderStrong,
      colorBorderSecondary: c.border,
      colorFillSecondary: c.bgSoft,
      colorFillTertiary: c.bgSoft,
      borderRadius: 10,
      lineHeight: 1.62,
      controlHeight: 34,
      wireframe: false,
      boxShadowSecondary: c.shadow,
    },
    components: {
      Layout: {
        bodyBg: c.bg,
        headerBg: c.bgElev,
        siderBg: 'transparent',
        headerHeight: 56,
        headerPadding: '0 20px',
      },
      Menu: {
        itemBorderRadius: 9,
        itemHeight: 38,
        itemMarginInline: 8,
        itemBg: 'transparent',
        darkItemBg: 'transparent',
        darkItemColor: c.sideSoft,
        darkItemHoverBg: c.sideHover,
        darkItemHoverColor: c.sideText,
        darkItemSelectedBg: c.sideActiveBg,
        darkItemSelectedColor: c.sideActiveText,
        darkSubMenuItemBg: 'transparent',
        darkGroupTitleColor: c.sideDim,
      },
      Table: {
        headerBg: c.bgSoft,
        headerColor: c.textSoft,
        headerSplitColor: c.border,
        borderColor: c.border,
        rowHoverBg: c.brandSoft,
        colorBgContainer: c.bgElev,
      },
      Card: { colorBorderSecondary: c.border },
      // 实心主按钮：主色底 + 深色文字（浅色主题 8.71:1）
      Button: {
        primaryShadow: 'none',
        defaultShadow: 'none',
        primaryColor: c.onBrand,
        defaultBorderColor: c.borderStrong,
      },
      Tag: { defaultBg: c.bgSoft, defaultColor: c.textSoft },
      Modal: { contentBg: c.bgElev, headerBg: c.bgElev },
      Input: { activeBorderColor: c.brand, hoverBorderColor: c.brand },
      Select: { optionSelectedBg: c.brandSoft },
    },
  };
}
