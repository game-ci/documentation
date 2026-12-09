// The GitHub Prism theme, with token colours darkened just enough for WCAG AA contrast (4.5:1)
// on its background.
const { themes } = require('prism-react-renderer');

const accessibleColours = {
  '#999988': '#717165',
  '#e3116c': '#da1068',
  '#36acaa': '#277c7a',
  '#00a4db': '#0079a2',
  '#d73a49': '#ce3846',
};

module.exports = {
  ...themes.github,
  styles: themes.github.styles.map((token) => {
    const accessibleColour = accessibleColours[token.style.color];
    return accessibleColour
      ? { ...token, style: { ...token.style, color: accessibleColour } }
      : token;
  }),
};
