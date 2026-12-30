// The studio's utility list is inline, so it needs no source scanning.
module.exports = function studioCSS(source) {
  const done = this.async();
  import("tailwindcss").then(({compile}) => compile(source)).then(css => css.build([])).then(result => done(null, result), done);
};
