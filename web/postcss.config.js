// 显式声明空的 PostCSS 配置。
// 作用：阻止 Vite 向上查找并继承上层项目（../postcss.config.js 引用了本项目未安装的 tailwindcss）。
export default {
  plugins: {},
};
